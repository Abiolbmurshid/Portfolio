from django.urls import reverse_lazy
from django.views.generic import ListView, CreateView, UpdateView, DeleteView
from .models import EmployeeRecord

class RecordListView(ListView):
    model = EmployeeRecord
    template_name = 'records/record_list.html'
    context_object_name = 'records'

class RecordCreateView(CreateView):
    model = EmployeeRecord
    fields = ('name', 'role', 'team')
    template_name = 'records/record_form.html'
    success_url = reverse_lazy('record-list')

class RecordUpdateView(UpdateView):
    model = EmployeeRecord
    fields = ('name', 'role', 'team')
    template_name = 'records/record_form.html'
    success_url = reverse_lazy('record-list')

class RecordDeleteView(DeleteView):
    model = EmployeeRecord
    template_name = 'records/record_confirm_delete.html'
    success_url = reverse_lazy('record-list')
