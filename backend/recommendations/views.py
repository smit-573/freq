from rest_framework.response import Response
from rest_framework.views import APIView
from music.serializers import TrackSerializer
from .engine import get_hybrid_recommendations, get_similar_tracks, calculate_taste_match


class ForYouView(APIView):
    """GET /api/recommendations/for-you/"""

    def get(self, request):
        tracks = get_hybrid_recommendations(request.user.id, n=20)
        serializer = TrackSerializer(tracks, many=True, context={'request': request})
        return Response(serializer.data)


class SimilarTracksView(APIView):
    """GET /api/recommendations/similar/<track_id>/"""

    def get(self, request, track_id):
        tracks = get_similar_tracks(track_id, n=10)
        serializer = TrackSerializer(tracks, many=True, context={'request': request})
        return Response(serializer.data)


class TasteMatchView(APIView):
    """GET /api/recommendations/taste-match/<user_id>/"""

    def get(self, request, user_id):
        match_pct = calculate_taste_match(request.user.id, user_id)
        return Response({'match_percentage': match_pct})
