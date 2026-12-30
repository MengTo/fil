#!/bin/bash
exec /usr/bin/env -i USER="$USER" LOGNAME="$USER" HOME="$HOME" TERM=xterm-256color LANG=en_US.UTF-8 "$(dirname "$0")/runner" google
