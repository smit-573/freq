from django.db import models


class Post(models.Model):
    """Social feed post — can include text, track card, image, artist tag."""
    user = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='posts')
    content = models.TextField()
    image_url = models.TextField(blank=True, default='')
    track = models.ForeignKey('music.Track', on_delete=models.SET_NULL, null=True, blank=True, related_name='posts')
    tagged_artist = models.ForeignKey('music.Artist', on_delete=models.SET_NULL, null=True, blank=True)
    is_hot_take = models.BooleanField(default=False)
    rating = models.IntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'posts'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username}: {self.content[:50]}"

    @property
    def likes_count(self):
        return self.likes.count()

    @property
    def comments_count(self):
        return self.comments.count()

    @property
    def reposts_count(self):
        return self.reposts.count()


class Like(models.Model):
    user = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='likes')
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='likes')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'likes'
        unique_together = ('user', 'post')


class Comment(models.Model):
    user = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='comments')
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'comments'
        ordering = ['created_at']


class Repost(models.Model):
    user = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='reposts')
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='reposts')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'reposts'
        unique_together = ('user', 'post')


class Bookmark(models.Model):
    user = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='bookmarks')
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='bookmarks')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'bookmarks'
        unique_together = ('user', 'post')


class ListeningActivity(models.Model):
    """Tracks what users are listening to — powers the live feed."""
    user = models.ForeignKey('accounts.User', on_delete=models.CASCADE, related_name='listening_activity')
    track = models.ForeignKey('music.Track', on_delete=models.CASCADE, related_name='listeners')
    duration_seconds = models.IntegerField(default=0)
    listened_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'listening_activity'
        ordering = ['-listened_at']
