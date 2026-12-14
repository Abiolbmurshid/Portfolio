from django.db import models
from django.urls import reverse

class Book(models.Model):
    title = models.CharField(max_length=200)
    author = models.CharField(max_length=80)
    page_count = models.PositiveIntegerField()

    def get_absolute_url(self):
        return reverse('book-detail', kwargs={'pk': self.pk})
