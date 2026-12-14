# Django sketch — requires a Django project and app.
from django.db import models
from django.shortcuts import render

class ClassSession(models.Model):
    title = models.CharField(max_length=120)
    starts_at = models.DateTimeField()

def class_list(request):
    sessions = ClassSession.objects.order_by('starts_at')
    return render(request, 'planner/classes.html', {'sessions': sessions})
