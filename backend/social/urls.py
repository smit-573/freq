from django.urls import path
from . import views

urlpatterns = [
    path('feed/', views.FeedView.as_view(), name='feed'),
    path('posts/', views.CreatePostView.as_view(), name='create_post'),
    path('posts/<str:post_id>/', views.PostDetailView.as_view(), name='post_detail'),
    path('posts/<str:post_id>/like/', views.LikeToggleView.as_view(), name='like_toggle'),
    path('posts/<str:post_id>/comments/', views.CommentListCreateView.as_view(), name='comments'),
    path('posts/<str:post_id>/repost/', views.RepostToggleView.as_view(), name='repost_toggle'),
    path('posts/<str:post_id>/bookmark/', views.BookmarkToggleView.as_view(), name='bookmark_toggle'),
    path('users/<str:username>/posts/', views.UserPostsView.as_view(), name='user_posts'),
    path('users/<str:username>/reposts/', views.UserRepostsView.as_view(), name='user_reposts'),
    path('listening/', views.LogListeningView.as_view(), name='log_listening'),
    path('listening/feed/', views.ListeningFeedView.as_view(), name='listening_feed'),
    path('leaderboard/', views.MusicLeaderboardView.as_view(), name='music_leaderboard'),
]
