#!/usr/bin/env bash
set -euo pipefail

ADDIN_NAME="${ADDIN_NAME:-docx-polisher}"
SOURCE_DIR_ARG="${1:-}"
VERSION="${2:-${VERSION:-0.4.2}}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ -n "${SOURCE_DIR_ARG}" && -f "${SOURCE_DIR_ARG}/ribbon.xml" ]]; then
  SOURCE_DIR="$(cd "${SOURCE_DIR_ARG}" && pwd)"
elif [[ -f "${SCRIPT_DIR}/../ribbon.xml" ]]; then
  SOURCE_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
elif [[ -f "${SCRIPT_DIR}/../dist/ribbon.xml" ]]; then
  SOURCE_DIR="$(cd "${SCRIPT_DIR}/../dist" && pwd)"
else
  echo "Error: cannot locate built WPS add-in files (ribbon.xml)." >&2
  exit 1
fi

ADDONS_ROOT="${HOME}/.local/share/Kingsoft/wps/jsaddons"
FOLDER_NAME="${ADDIN_NAME}_${VERSION}"
TARGET_DIR="${ADDONS_ROOT}/${FOLDER_NAME}"
PUBLISH_PATH="${ADDONS_ROOT}/publish.xml"

mkdir -p "${ADDONS_ROOT}"
rm -rf "${TARGET_DIR}"
mkdir -p "${TARGET_DIR}"

# Copy static assets (excluding install scripts and template manifests)
for item in "${SOURCE_DIR}"/*; do
  base="$(basename "${item}")"
  if [[ "${base}" == "install-scripts" || "${base}" == "publish.xml" || "${base}" == "publish-intranet.xml" || "${base}" == "README.md" || "${base}" == *.bat ]]; then
    continue
  fi
  cp -R "${item}" "${TARGET_DIR}/"
done

FILE_URL="file://${TARGET_DIR}/"

if [[ -f "${PUBLISH_PATH}" ]]; then
  cp "${PUBLISH_PATH}" "${PUBLISH_PATH}.bak-$(date +%Y%m%d-%H%M%S)"
fi

cat > "${PUBLISH_PATH}" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<jsplugins>
  <jsplugin type="wps" name="${ADDIN_NAME}" url="${FILE_URL}" version="${VERSION}" enable="enable_dev" install="null" />
</jsplugins>
EOF

echo "Installed WPS add-in '${ADDIN_NAME}' -> ${TARGET_DIR}"
echo "Updated publish.xml -> ${PUBLISH_PATH}"
echo "Please restart WPS Writer (Linux/UOS/Kylin) and look for the '公文润色' tab."
