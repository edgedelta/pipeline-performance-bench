#!/usr/bin/env bash
set -euo pipefail
# Install the latest stable Logstash from Elastic's Linux tarball, which bundles
# its own JDK, and verify it against the published SHA-512.
# GitHub incidents last minutes, not seconds: retry for about two minutes.
retry=(--retry 8 --retry-delay 15 --retry-connrefused)
# The runner resolves the version with authenticated gh (tools/agent_versions.py);
# only ask the unauthenticated API when nothing was passed. Elastic ships 8.x and
# older 9.x patch lines alongside the newest, so take the highest stable tag.
version=${LOGSTASH_VERSION:-}
if [[ -z "$version" ]]; then
  version=$(curl -fLsS "${retry[@]}" 'https://api.github.com/repos/elastic/logstash/releases?per_page=100' | jq -er '[.[] | select(.draft == false and .prerelease == false) | .tag_name | select(test("^v[0-9]+\\.[0-9]+\\.[0-9]+$")) | ltrimstr("v")] | sort_by(split(".") | map(tonumber)) | last // error("No stable Logstash release found")')
fi
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
name="logstash-$version-linux-x86_64.tar.gz"
url="https://artifacts.elastic.co/downloads/logstash/$name"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
curl -fLsS "${retry[@]}" "$url" -o "$work/$name"
curl -fLsS "${retry[@]}" "$url.sha512" -o "$work/$name.sha512"
(cd "$work" && sha512sum -c "$name.sha512")
sudo rm -rf /opt/logstash
sudo mkdir -p /opt/logstash /etc/logstash /var/lib/logstash
sudo tar -xzf "$work/$name" -C /opt/logstash --strip-components=1
# Logstash 9 refuses to run as root, so it gets its own system user.
id logstash >/dev/null 2>&1 || sudo useradd --system --no-create-home --shell /usr/sbin/nologin logstash
sudo chown -R logstash:logstash /opt/logstash /var/lib/logstash
# Keep the stock JVM heap (1 GB) and pipeline settings: every agent runs its
# defaults. Only the data path moves out of the install directory.
sudo tee /etc/systemd/system/logstash.service >/dev/null <<'UNIT'
[Unit]
Description=Logstash pipeline benchmark
After=network-online.target
[Service]
User=logstash
Group=logstash
ExecStart=/opt/logstash/bin/logstash --path.data /var/lib/logstash --path.logs /var/lib/logstash/logs -f /etc/logstash/logstash.conf
Restart=no
LimitNOFILE=1048576
TimeoutStopSec=120
[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl stop logstash || true
sudo -u logstash /opt/logstash/bin/logstash --version
