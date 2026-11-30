#!/usr/bin/env bash
# wrapper dompet-hold-sapu — organ pemegang koin (tab "Dompet Hold Token")
# sapu holder OKLink tiap 10 mnt via agent-browser; pid & gudang di db/aiot/dompet-hold/
exec node "$(cd "$(dirname "$0")" && pwd)/dompet-hold-sapu.mjs"
