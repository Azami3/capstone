from django.urls import path
from .views import (
    AccidentAnalyticsView,
    DashboardStatsView,
    DisasterAnalyticsView,
    PredictiveDisasterAdvisoryView,
)

urlpatterns = [
    path('dashboard/stats/', DashboardStatsView.as_view()),
    path('analytics/accidents/', AccidentAnalyticsView.as_view()),
    path('analytics/disasters/', DisasterAnalyticsView.as_view()),
    path('analytics/disasters/predictive-advisory/', PredictiveDisasterAdvisoryView.as_view()),
]
