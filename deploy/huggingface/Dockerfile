# POLYGLOT ELITE on a Hugging Face Docker Space (see README.md in this folder and docs/OPERATIONS.md).
# One container runs everything: PostgreSQL 16, LanguageTool, the Whisper speech recogniser and the
# Next.js app on port 7860. The code, start.sh and backup.py come from the public GitHub repository
# (COMMIT: a branch or a commit), so this Dockerfile is the only file the Space needs.
ARG BASE=ubuntu:24.04
FROM $BASE
ENV DEBIAN_FRONTEND=noninteractive LANG=C.UTF-8
# @local-ca@ (build-local.sh inserts the build machine's proxy CA here; nothing on Hugging Face)
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl git xz-utils tini \
      postgresql-16 openjdk-17-jre-headless maven python3-venv \
 && rm -rf /var/lib/apt/lists/*
ARG NODE_VERSION=22.23.5
RUN curl -fsSL "https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-linux-x64.tar.xz" \
  | tar -xJ -C /usr/local --strip-components=1 --exclude CHANGELOG.md --exclude README.md --exclude LICENSE

# Hugging Face runs the container as uid 1000, which is the image's "ubuntu" user.
USER ubuntu
ENV HOME=/home/ubuntu
WORKDIR /home/ubuntu

ARG REPO=https://github.com/cripizz080-arch/polyglot-elite.git
ARG COMMIT=main
RUN git clone --filter=blob:none "$REPO" app && git -C app checkout --quiet "$COMMIT" && git -C app log --oneline -1
WORKDIR /home/ubuntu/app

# Language services (same versions as scripts/services/setup.sh).
ARG MAVEN_OPTS=
RUN mvn -q -f scripts/services/languagetool/pom.xml dependency:copy-dependencies -DoutputDirectory="$PWD/.cache/languagetool/lib" && rm -rf "$HOME/.m2"
RUN python3 -m venv .venv-stt \
 && .venv-stt/bin/pip install --no-cache-dir -q faster-whisper==1.2.1 "av>=14,<16" huggingface_hub==2.8.0 \
 && HF_HOME=.cache/hf .venv-stt/bin/python -I -c 'from faster_whisper import WhisperModel; WhisperModel("small", device="cpu", compute_type="int8")'

# The app.
RUN npm ci --no-audit --no-fund && npm run build && npm cache clean --force

RUN cp deploy/huggingface/start.sh deploy/huggingface/backup.py /home/ubuntu/
ENV NODE_ENV=production PORT=7860
EXPOSE 7860
ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["bash", "/home/ubuntu/start.sh"]
