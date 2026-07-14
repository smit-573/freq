from django.urls import path
from . import views

urlpatterns = [
    path('for-you/', views.ForYouView.as_view(), name='for_you'),
    path('similar/<int:track_id>/', views.SimilarTracksView.as_view(), name='similar_tracks'),
    path('taste-match/<int:user_id>/', views.TasteMatchView.as_view(), name='taste_match'),
]
