from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.db.models import Q
from accounts.models import Follow, Notification
from music.models import Track, Artist
from .models import Post, Like, Comment, Repost, Bookmark, ListeningActivity
from .serializers import PostSerializer, PostCreateSerializer, CommentSerializer, ListeningActivitySerializer


class FeedView(APIView):
    """GET /api/social/feed/?tab=foryou|friends&page=1"""

    def get(self, request):
        tab = request.query_params.get('tab', 'foryou')
        if tab == 'friends':
            following_ids = Follow.objects.filter(follower=request.user).values_list('following_id', flat=True)
            posts = Post.objects.filter(user_id__in=following_ids)
        else:
            posts = Post.objects.all()
        posts = posts.select_related('user', 'track', 'track__artist', 'tagged_artist')[:50]
        serializer = PostSerializer(posts, many=True, context={'request': request})
        return Response(serializer.data)


class CreatePostView(APIView):
    """POST /api/social/posts/"""

    def post(self, request):
        serializer = PostCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        kwargs = {'user': request.user}
        track_id = serializer.validated_data.pop('track_id', None)
        artist_id = serializer.validated_data.pop('tagged_artist_id', None)
        if track_id:
            try:
                kwargs['track'] = Track.objects.get(id=track_id)
            except Track.DoesNotExist:
                pass
        if artist_id:
            try:
                kwargs['tagged_artist'] = Artist.objects.get(id=artist_id)
            except Artist.DoesNotExist:
                pass
        # Safeguard: Replace None values with empty string for non-nullable database fields
        if serializer.validated_data.get('content') is None:
            serializer.validated_data['content'] = ''
        if serializer.validated_data.get('image_url') is None:
            serializer.validated_data['image_url'] = ''

        post = Post.objects.create(**kwargs, **serializer.validated_data)
        return Response(PostSerializer(post, context={'request': request}).data, status=status.HTTP_201_CREATED)


class PostDetailView(APIView):
    """GET/DELETE /api/social/posts/<id>/"""

    def get(self, request, post_id):
        try:
            post = Post.objects.select_related('user', 'track', 'track__artist', 'tagged_artist').get(id=post_id)
        except Post.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(PostSerializer(post, context={'request': request}).data)

    def delete(self, request, post_id):
        try:
            post = Post.objects.get(id=post_id, user=request.user)
            post.delete()
            return Response({'status': 'deleted'})
        except Post.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)


class LikeToggleView(APIView):
    """POST /api/social/posts/<id>/like/"""

    def post(self, request, post_id):
        try:
            post = Post.objects.get(id=post_id)
        except Post.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        like, created = Like.objects.get_or_create(user=request.user, post=post)
        if not created:
            like.delete()
            return Response({'status': 'unliked', 'likes_count': post.likes_count})
        if post.user != request.user:
            Notification.objects.create(
                user=post.user, from_user=request.user, notification_type='like',
                title=f'{request.user.username} liked your post',
            )
        return Response({'status': 'liked', 'likes_count': post.likes_count})


class CommentListCreateView(APIView):
    """GET/POST /api/social/posts/<id>/comments/"""

    def get(self, request, post_id):
        comments = Comment.objects.filter(post_id=post_id).select_related('user')[:50]
        return Response(CommentSerializer(comments, many=True).data)

    def post(self, request, post_id):
        try:
            post = Post.objects.get(id=post_id)
        except Post.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        comment = Comment.objects.create(user=request.user, post=post, content=request.data.get('content', ''))
        if post.user != request.user:
            Notification.objects.create(
                user=post.user, from_user=request.user, notification_type='comment',
                title=f'{request.user.username} commented on your post',
            )
        return Response(CommentSerializer(comment).data, status=status.HTTP_201_CREATED)


class RepostToggleView(APIView):
    """POST /api/social/posts/<id>/repost/"""

    def post(self, request, post_id):
        try:
            post = Post.objects.get(id=post_id)
        except Post.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        repost, created = Repost.objects.get_or_create(user=request.user, post=post)
        if not created:
            repost.delete()
            return Response({'status': 'unreposted', 'reposts_count': post.reposts_count})
        return Response({'status': 'reposted', 'reposts_count': post.reposts_count})


class BookmarkToggleView(APIView):
    """POST /api/social/posts/<id>/bookmark/"""

    def post(self, request, post_id):
        try:
            post = Post.objects.get(id=post_id)
        except Post.DoesNotExist:
            return Response({'error': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        bookmark, created = Bookmark.objects.get_or_create(user=request.user, post=post)
        if not created:
            bookmark.delete()
            return Response({'status': 'unbookmarked'})
        return Response({'status': 'bookmarked'})


class UserPostsView(APIView):
    """GET /api/social/users/<username>/posts/"""

    def get(self, request, username):
        posts = Post.objects.filter(user__username=username).select_related('user', 'track', 'track__artist', 'tagged_artist')[:50]
        return Response(PostSerializer(posts, many=True, context={'request': request}).data)


class UserRepostsView(APIView):
    """GET /api/social/users/<username>/reposts/"""

    def get(self, request, username):
        repost_ids = Repost.objects.filter(user__username=username).values_list('post_id', flat=True)[:50]
        posts = Post.objects.filter(id__in=repost_ids).select_related('user', 'track', 'track__artist', 'tagged_artist')
        return Response(PostSerializer(posts, many=True, context={'request': request}).data)


class LogListeningView(APIView):
    """POST /api/social/listening/"""

    def post(self, request):
        track_id = request.data.get('track_id')
        duration_seconds = int(request.data.get('duration_seconds', 0))
        try:
            track = Track.objects.get(id=track_id)
        except Track.DoesNotExist:
            return Response({'error': 'Track not found'}, status=status.HTTP_404_NOT_FOUND)
        ListeningActivity.objects.create(user=request.user, track=track, duration_seconds=duration_seconds)
        return Response({'status': 'logged'})


class ListeningFeedView(APIView):
    """GET /api/social/listening/feed/ - What people are listening to."""

    def get(self, request):
        activities = ListeningActivity.objects.select_related('user', 'track', 'track__artist').all()[:30]
        return Response(ListeningActivitySerializer(activities, many=True).data)


class MusicLeaderboardView(APIView):
    """GET /api/social/leaderboard/ - Top listeners by total play duration."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from django.db.models import Sum
        from django.db.models.functions import Coalesce
        from accounts.models import User
        users = User.objects.annotate(
            total_duration=Coalesce(Sum('listening_activity__duration_seconds'), 0)
        ).order_by('-total_duration')[:15]

        data = []
        for user in users:
            data.append({
                'id': str(user.id),
                'username': user.username,
                'avatar_url': user.avatar_url,
                'is_verified': user.is_verified,
                'listening_count': user.total_duration
            })
        return Response(data)
