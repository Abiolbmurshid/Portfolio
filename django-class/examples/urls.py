from django.urls import path
from .views import RecordListView, RecordCreateView, RecordUpdateView, RecordDeleteView

urlpatterns = [
    path('', RecordListView.as_view(), name='record-list'),
    path('new/', RecordCreateView.as_view(), name='record-create'),
    path('<int:pk>/edit/', RecordUpdateView.as_view(), name='record-update'),
    path('<int:pk>/delete/', RecordDeleteView.as_view(), name='record-delete'),
]
