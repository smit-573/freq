from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Q, Count
from .models import Artist, Track, VinylWallItem
from .serializers import ArtistSerializer, TrackSerializer, VinylWallItemSerializer


class ArtistListView(APIView):
    """GET /api/music/artists/?q=search&genre=pop"""

    def get(self, request):
        artists = Artist.objects.all()
        q = request.query_params.get('q', '').strip()
        genre = request.query_params.get('genre', '').strip()
        if q:
            artists = artists.filter(name__icontains=q)
        if genre:
            artists = artists.filter(genres__contains=[genre])
        artists = artists[:50]
        serializer = ArtistSerializer(artists, many=True)
        return Response(serializer.data)


class ArtistDetailView(APIView):
    """GET /api/music/artists/<id>/"""

    def get(self, request, artist_id):
        try:
            artist = Artist.objects.get(id=artist_id)
        except Artist.DoesNotExist:
            return Response({'error': 'Artist not found'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ArtistSerializer(artist)
        data = serializer.data
        data['tracks'] = TrackSerializer(artist.tracks.all()[:20], many=True, context={'request': request}).data
        return Response(data)


class TrackListView(APIView):
    """GET /api/music/tracks/?q=search&artist_id=1"""

    def get(self, request):
        tracks = Track.objects.select_related('artist').all()
        q = request.query_params.get('q', '').strip()
        artist_id = request.query_params.get('artist_id')
        if q:
            tracks = tracks.filter(Q(title__icontains=q) | Q(artist__name__icontains=q))
        if artist_id:
            tracks = tracks.filter(artist_id=artist_id)
        tracks = tracks[:50]
        serializer = TrackSerializer(tracks, many=True, context={'request': request})
        return Response(serializer.data)


class TrackDetailView(APIView):
    """GET /api/music/tracks/<id>/"""

    def get(self, request, track_id):
        try:
            track = Track.objects.select_related('artist').get(id=track_id)
        except Track.DoesNotExist:
            return Response({'error': 'Track not found'}, status=status.HTTP_404_NOT_FOUND)
        serializer = TrackSerializer(track, context={'request': request})
        return Response(serializer.data)


class TrendingTracksView(APIView):
    """GET /api/music/tracks/trending/ - Tracks most added to vinyl walls."""

    def get(self, request):
        tracks = Track.objects.annotate(
            wall_count=Count('vinyl_appearances')
        ).order_by('-wall_count', '-popularity')[:20]
        serializer = TrackSerializer(tracks, many=True, context={'request': request})
        return Response(serializer.data)


class VinylWallView(APIView):
    """GET /api/music/vinyl-wall/<username>/ - User's vinyl wall.
       POST /api/music/vinyl-wall/ - Add track to own wall.
       DELETE /api/music/vinyl-wall/<item_id>/ - Remove from wall."""

    def get(self, request, username=None):
        from accounts.models import User
        if username:
            try:
                user = User.objects.get(username=username)
            except User.DoesNotExist:
                return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
        else:
            user = request.user
        items = VinylWallItem.objects.filter(user=user).select_related('track__artist')
        serializer = VinylWallItemSerializer(items, many=True)
        return Response(serializer.data)

    def post(self, request):
        track_id = request.data.get('track_id')
        note = request.data.get('note', '')
        try:
            track = Track.objects.get(id=track_id)
        except Track.DoesNotExist:
            return Response({'error': 'Track not found'}, status=status.HTTP_404_NOT_FOUND)
        max_pos = VinylWallItem.objects.filter(user=request.user).count()
        item, created = VinylWallItem.objects.get_or_create(
            user=request.user, track=track,
            defaults={'position': max_pos, 'note': note}
        )
        if not created:
            return Response({'error': 'Already in vinyl wall'}, status=status.HTTP_400_BAD_REQUEST)
        serializer = VinylWallItemSerializer(item)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def delete(self, request, item_id=None):
        try:
            item = VinylWallItem.objects.get(id=item_id, user=request.user)
            item.delete()
            return Response({'status': 'removed'})
        except VinylWallItem.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)


class VinylWallReorderView(APIView):
    """PUT /api/music/vinyl-wall/reorder/ - Reorder vinyl wall items."""

    def put(self, request):
        items = request.data.get('items', [])
        for item_data in items:
            try:
                item = VinylWallItem.objects.get(id=item_data['id'], user=request.user)
                item.position = item_data['position']
                item.save()
            except (VinylWallItem.DoesNotExist, KeyError):
                continue
        return Response({'status': 'reordered'})


class SearchView(APIView):
    """GET /api/music/search/?q=query - Unified search."""

    def get(self, request):
        import urllib.request
        import urllib.parse
        import json

        q = request.query_params.get('q', '').strip()
        if len(q) < 2:
            return Response({'artists': [], 'tracks': []})

        # 1. Fetch from iTunes Search API
        itunes_results = []
        try:
            url = f"https://itunes.apple.com/search?term={urllib.parse.quote(q)}&limit=15&media=music"
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=5) as response:
                data = json.loads(response.read().decode())
                itunes_results = data.get('results', [])
        except Exception as e:
            print("iTunes Search error:", e)

        # 2. Convert and save results to local database
        for item in itunes_results:
            artist_name = item.get('artistName')
            track_title = item.get('trackName')
            preview_url = item.get('previewUrl')
            album_name = item.get('collectionName', '')
            album_art = item.get('artworkUrl100', '').replace('100x100bb', '400x400bb')
            track_id = str(item.get('trackId'))
            artist_id = str(item.get('artistId'))

            if not artist_name or not track_title or not preview_url:
                continue

            artist, _ = Artist.objects.get_or_create(
                spotify_id=f"itunes-{artist_id}",
                defaults={
                    'name': artist_name,
                    'image_url': album_art,
                    'genres': [item.get('primaryGenreName', 'Pop')],
                    'popularity': 85
                }
            )

            Track.objects.get_or_create(
                spotify_id=f"itunes-{track_id}",
                defaults={
                    'title': track_title,
                    'artist': artist,
                    'album_name': album_name,
                    'album_art_url': album_art,
                    'preview_url': preview_url,
                    'popularity': 90,
                    'genres': [item.get('primaryGenreName', 'Pop')]
                }
            )

        # 3. Retrieve from database
        artists = Artist.objects.filter(name__icontains=q)[:10]
        tracks = Track.objects.filter(
            Q(title__icontains=q) | Q(artist__name__icontains=q)
        ).select_related('artist')[:10]

        return Response({
            'artists': ArtistSerializer(artists, many=True).data,
            'tracks': TrackSerializer(tracks, many=True, context={'request': request}).data,
        })
