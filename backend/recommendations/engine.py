"""
Freq ML Recommendation Engine
- Content-based filtering (cosine similarity on audio features)
- Collaborative filtering (SVD on user interactions)
- Hybrid recommender (weighted blend)
- Taste match (% similarity between users)
"""
import numpy as np
from django.db.models import Count


def _get_audio_feature_vector(track):
    """Extract audio features as a numpy vector."""
    features = track.audio_features or {}
    return np.array([
        features.get('danceability', 0.5),
        features.get('energy', 0.5),
        features.get('valence', 0.5),
        features.get('tempo', 120) / 200,
        features.get('acousticness', 0.5),
        features.get('instrumentalness', 0.0),
        features.get('speechiness', 0.1),
        features.get('liveness', 0.2),
    ])


def cosine_similarity(vec_a, vec_b):
    """Calculate cosine similarity between two vectors."""
    if np.linalg.norm(vec_a) == 0 or np.linalg.norm(vec_b) == 0:
        return 0.0
    return float(np.dot(vec_a, vec_b) / (np.linalg.norm(vec_a) * np.linalg.norm(vec_b)))


def get_content_based_recommendations(user_id, n=20):
    """Recommend tracks similar to user's vinyl wall based on audio features, falling back to favorite artists/genres."""
    from music.models import Track, VinylWallItem
    from accounts.models import User, FavoriteArtist

    wall_items = VinylWallItem.objects.filter(user_id=user_id).select_related('track')
    if not wall_items.exists():
        # Fallback 1: Recommend tracks by followed/favorite artists
        fav_artists = list(FavoriteArtist.objects.filter(user_id=user_id).values_list('artist_name', flat=True))
        if fav_artists:
            tracks = list(Track.objects.filter(artist__name__in=fav_artists).order_by('-popularity')[:n])
            if len(tracks) >= n:
                return tracks
            extra = n - len(tracks)
            popular = list(Track.objects.exclude(id__in=[t.id for t in tracks]).order_by('-popularity')[:extra])
            return tracks + popular

        # Fallback 2: Recommend tracks by favorite genres
        try:
            user = User.objects.get(id=user_id)
            if user.favorite_genres:
                # Query tracks containing overlaps in favorite genres
                tracks = list(Track.objects.filter(genres__overlap=user.favorite_genres).order_by('-popularity')[:n])
                if len(tracks) >= n:
                    return tracks
                extra = n - len(tracks)
                popular = list(Track.objects.exclude(id__in=[t.id for t in tracks]).order_by('-popularity')[:extra])
                return tracks + popular
        except Exception:
            pass

        return list(Track.objects.order_by('-popularity')[:n])

    wall_track_ids = [item.track_id for item in wall_items]
    wall_vectors = []
    for item in wall_items:
        wall_vectors.append(_get_audio_feature_vector(item.track))

    if not wall_vectors:
        return Track.objects.order_by('-popularity')[:n]

    user_profile = np.mean(wall_vectors, axis=0)

    candidates = Track.objects.exclude(id__in=wall_track_ids).order_by('-popularity')[:200]
    scored = []
    for track in candidates:
        vec = _get_audio_feature_vector(track)
        score = cosine_similarity(user_profile, vec)
        scored.append((track, score))

    scored.sort(key=lambda x: x[1], reverse=True)
    return [t for t, s in scored[:n]]


def get_collaborative_recommendations(user_id, n=20):
    """Simple collaborative filtering based on shared vinyl wall items."""
    from music.models import Track, VinylWallItem
    from accounts.models import User

    my_track_ids = set(VinylWallItem.objects.filter(user_id=user_id).values_list('track_id', flat=True))
    if not my_track_ids:
        return Track.objects.order_by('-popularity')[:n]

    similar_users = VinylWallItem.objects.filter(
        track_id__in=my_track_ids
    ).exclude(user_id=user_id).values('user_id').annotate(
        shared=Count('id')
    ).order_by('-shared')[:10]

    similar_user_ids = [u['user_id'] for u in similar_users]
    recommended_track_ids = VinylWallItem.objects.filter(
        user_id__in=similar_user_ids
    ).exclude(
        track_id__in=my_track_ids
    ).values('track_id').annotate(
        count=Count('id')
    ).order_by('-count')[:n]

    track_ids = [r['track_id'] for r in recommended_track_ids]
    return list(Track.objects.filter(id__in=track_ids))


def get_hybrid_recommendations(user_id, n=20):
    """Weighted blend of content-based and collaborative."""
    content = get_content_based_recommendations(user_id, n=n*2)
    collab = get_collaborative_recommendations(user_id, n=n*2)

    seen = set()
    result = []
    for track in collab:
        if track.id not in seen:
            seen.add(track.id)
            result.append(track)
    for track in content:
        if track.id not in seen:
            seen.add(track.id)
            result.append(track)

    return result[:n]


def calculate_taste_match(user1_id, user2_id):
    """Calculate taste match percentage between two users."""
    from music.models import VinylWallItem
    from accounts.models import FavoriteArtist

    artists1 = set(FavoriteArtist.objects.filter(user_id=user1_id).values_list('artist_name', flat=True))
    artists2 = set(FavoriteArtist.objects.filter(user_id=user2_id).values_list('artist_name', flat=True))

    artist_score = 0
    if artists1 and artists2:
        intersection = artists1 & artists2
        union = artists1 | artists2
        artist_score = len(intersection) / len(union) if union else 0

    tracks1 = list(VinylWallItem.objects.filter(user_id=user1_id).select_related('track')[:20])
    tracks2 = list(VinylWallItem.objects.filter(user_id=user2_id).select_related('track')[:20])

    audio_score = 0
    if tracks1 and tracks2:
        vecs1 = [_get_audio_feature_vector(item.track) for item in tracks1]
        vecs2 = [_get_audio_feature_vector(item.track) for item in tracks2]
        profile1 = np.mean(vecs1, axis=0)
        profile2 = np.mean(vecs2, axis=0)
        audio_score = cosine_similarity(profile1, profile2)

    combined = (0.5 * artist_score + 0.5 * audio_score) * 100
    return round(min(combined, 100))


def get_similar_tracks(track_id, n=10):
    """Find tracks similar to a given track by audio features."""
    from music.models import Track

    try:
        target = Track.objects.get(id=track_id)
    except Track.DoesNotExist:
        return []

    target_vec = _get_audio_feature_vector(target)
    candidates = Track.objects.exclude(id=track_id).order_by('-popularity')[:200]

    scored = []
    for track in candidates:
        vec = _get_audio_feature_vector(track)
        score = cosine_similarity(target_vec, vec)
        scored.append((track, score))

    scored.sort(key=lambda x: x[1], reverse=True)
    return [t for t, s in scored[:n]]
