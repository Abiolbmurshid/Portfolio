from django.db import models

class EmployeeRecord(models.Model):
    name = models.CharField(max_length=80)
    role = models.CharField(max_length=80)
    team = models.CharField(max_length=60)

    def __str__(self):
        return self.name
