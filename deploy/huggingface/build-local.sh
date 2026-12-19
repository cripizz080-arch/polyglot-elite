#!/usr/bin/env bash
# Builds the Space image on a machine whose network goes through an HTTPS proxy with its own CA
# (such as the development container): the CA file named by LOCAL_CA is added to the image and apt
# switches to HTTPS. Maven cannot reach Maven Central through such a proxy, so the LanguageTool jars
# already fetched by `npm run services:setup` (.cache/languagetool/lib) are copied in instead.
# The base image comes from Amazon's mirror of Docker Hub (BASE) to avoid Docker Hub's rate limit.
# On Hugging Face the plain Dockerfile is used as it is.
#   LOCAL_CA=/path/ca.crt bash deploy/huggingface/build-local.sh [commit]
# The image takes start.sh and backup.py from GitHub at that commit, so push changes first.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
ctx="$(mktemp -d)"; trap 'rm -rf "$ctx"' EXIT
cp "${LOCAL_CA:?set LOCAL_CA}" "$ctx/local-ca.crt"
inject='COPY local-ca.crt /usr/local/share/ca-certificates/local-ca.crt\nRUN sed -i "s#http://#https://#g" /etc/apt/sources.list.d/ubuntu.sources \&\& printf "Acquire::https::CAInfo \\"/usr/local/share/ca-certificates/local-ca.crt\\";\\n" > /etc/apt/apt.conf.d/99local-ca\nENV NODE_EXTRA_CA_CERTS=/usr/local/share/ca-certificates/local-ca.crt SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt PIP_CERT=/etc/ssl/certs/ca-certificates.crt REQUESTS_CA_BUNDLE=/etc/ssl/certs/ca-certificates.crt'
repo="$(cd "$here/../.." && pwd)"
cp -r "$repo/.cache/languagetool/lib" "$ctx/languagetool-lib"
sed -e "s|^# @local-ca@.*|$inject|" \
    -e 's|^RUN mvn .*|COPY --chown=ubuntu:ubuntu languagetool-lib .cache/languagetool/lib|' "$here/Dockerfile" > "$ctx/Dockerfile"
proxy="${HTTPS_PROXY:-${https_proxy:-}}"
mvn_opts=""
if [ -n "$proxy" ]; then hp="${proxy#*://}"; hp="${hp%/}"; mvn_opts="-Dhttps.proxyHost=${hp%:*} -Dhttps.proxyPort=${hp##*:}"; fi
docker build --network host --build-arg "https_proxy=$proxy" --build-arg "HTTPS_PROXY=$proxy" \
  --build-arg "MAVEN_OPTS=$mvn_opts" --build-arg "COMMIT=${1:-main}" --build-arg BASE=public.ecr.aws/docker/library/ubuntu:24.04 -t polyglot-space "$ctx"
