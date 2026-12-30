#!/bin/sh
# Installs the pinned Arduino toolchain into .tools/.
set -eu
cd "$(dirname "$0")/.."
# Linux builds are for the Dockerfile and netlify.toml. Outside a container the compiler needs macOS.
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64)
    platform=macOS_ARM64
    sha256=bf7a6ee89b63ee95f708c20bcb60fdb81037da1319269187ee100528f5ad1bd1 ;;
  Linux-aarch64)
    platform=Linux_ARM64
    sha256=4aa3b383db5184f61ecb93b7f0448d91d706effc8ea6f26290fb9b1a37ab8096 ;;
  Linux-x86_64)
    platform=Linux_64bit
    sha256=a5ad085d1b02fd4010df18b1bbf20453276efe6c6e2ac323baa0cac4e96a85b4 ;;
  *)
    echo "Use macOS on Apple silicon, or Docker on 64-bit ARM or x86." >&2
    exit 1 ;;
esac
archive=arduino-cli_1.2.2_$platform.tar.gz
verify() {
  if command -v sha256sum >/dev/null; then
    echo "$sha256  $archive" | sha256sum -c -
  else
    echo "$sha256  $archive" | shasum -a 256 -c -
  fi
}
mkdir -p .tools
cd .tools
if ! verify >/dev/null 2>&1; then
  curl -fsSLO "https://downloads.arduino.cc/arduino-cli/$archive"
  verify
fi
tar -xzf "$archive" arduino-cli
export ARDUINO_DIRECTORIES_DATA="$PWD/data"
export ARDUINO_DIRECTORIES_DOWNLOADS="$PWD/downloads"
export ARDUINO_DIRECTORIES_USER="$PWD/user"
if ! ./arduino-cli core list | grep -Eq '^arduino:avr +1\.8\.6 '; then
  ./arduino-cli core update-index
  ./arduino-cli core install arduino:avr@1.8.6
fi
echo "Toolchain ready."
