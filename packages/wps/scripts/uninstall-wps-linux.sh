#!/usr/bin/env bash
set -euo pipefail

ADDIN_NAME="${ADDIN_NAME:-docx-polisher}"
ADDONS_ROOT="${HOME}/.local/share/Kingsoft/wps/jsaddons"
PUBLISH_PATH="${ADDONS_ROOT}/publish.xml"

rm -rf "${ADDONS_ROOT}/${ADDIN_NAME}_"*
if [[ -f "${PUBLISH_PATH}" ]]; then
  sed -i "/name=\"${ADDIN_NAME}\"/d" "${PUBLISH_PATH}"
fi

echo "Uninstalled '${ADDIN_NAME}' from ${ADDONS_ROOT}. Restart WPS Writer to apply."
