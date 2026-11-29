FROM node:20-bookworm-slim

# System tools used by the converters:
#  LibreOffice (office <-> pdf), FFmpeg (video), Ghostscript (pdf compression), Poppler (pdf2image)
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
      libreoffice-writer libreoffice-calc libreoffice-impress \
      ffmpeg ghostscript poppler-utils \
      python3 python3-pip fonts-dejavu fonts-noto-core \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/app

COPY requirements.txt ./
RUN pip3 install --no-cache-dir --break-system-packages -r requirements.txt

COPY package*.json ./
RUN npm ci

COPY . .
RUN npx nest build && npm prune --omit=dev

ENV NODE_ENV=production
EXPOSE 5000
CMD ["node", "dist/main.js"]
