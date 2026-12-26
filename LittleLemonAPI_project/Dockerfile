
FROM python:3.12-slim

# Prevent Python from creating .pyc files
ENV PYTHONDONTWRITEBYTECODE=1

# Display Python logs immediately
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Install Pipenv
RUN pip install --no-cache-dir pipenv

# Copy dependency definitions
COPY Pipfile Pipfile.lock ./

# Install locked production dependencies
RUN pipenv install --system --deploy

# Copy Django application
COPY LittleLemon/ ./

# Start Django using Gunicorn
CMD ["gunicorn", "--bind", "0.0.0.0:8001", "LittleLemon.wsgi:application"]
