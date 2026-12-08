FROM python:3.12-slim-bookworm
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    JOB_HUNTER_DATA=/data/files \
    JOB_HUNTER_PROGRESS=/data/state/progress.sqlite3 \
    WORKSPACE_COMMUNITY_PROGRESS=/data/state/community.sqlite3 \
    WORKSPACE_EMAIL_OUTREACH_DB=/data/state/email-outreach.sqlite3 \
    JOB_HUNTER_SCREENSHOT_UPLOADS=/data/state/screenshot-uploads.sqlite3
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY hosted.py tracker.py email_outreach.py progress.py community.py screenshot_uploads.py screenshot_intake.py start.sh ./
COPY seed.enc screenshot-intake.enc ./
COPY public/ public/
COPY design-log/ design-log/
CMD ["sh", "/app/start.sh"]
