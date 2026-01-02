import os
from datetime import datetime
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

from config import Config

REPORT_DIR = os.path.join(os.path.dirname(__file__), '..', 'static', 'reports')
os.makedirs(REPORT_DIR, exist_ok=True)


def generate_reports_pngs(appts, bills):
    paths = []

    # Chart 1: Appointments by status
    status_counts = {}
    for a in appts:
        status_counts[a['status']] = status_counts.get(a['status'], 0) + 1
    plt.figure()
    plt.bar(list(status_counts.keys()), list(status_counts.values()))
    plt.title('Appointments by Status')
    plt.xlabel('Status')
    plt.ylabel('Count')
    p1 = os.path.join(REPORT_DIR, 'appointments_by_status.png')
    plt.tight_layout(); plt.savefig(p1); plt.close()
    paths.append(p1)

    # Chart 2: Revenue over time (sum per day)
    rev = {}
    for b in bills:
        day = b['ts'][:10]
        rev[day] = rev.get(day, 0) + b['amount']
    xs = sorted(rev.keys())
    ys = [rev[d] for d in xs]
    plt.figure()
    plt.plot(xs, ys, marker='o')
    plt.title('Revenue by Day (INR)')
    plt.xlabel('Date')
    plt.ylabel('INR')
    p2 = os.path.join(REPORT_DIR, 'revenue_by_day.png')
    plt.tight_layout(); plt.savefig(p2); plt.close()
    paths.append(p2)

    return paths 