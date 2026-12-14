from django import forms
from .models import EmployeeRecord

class EmployeeRecordForm(forms.ModelForm):
    class Meta:
        model = EmployeeRecord
        fields = ('name', 'role', 'team')
