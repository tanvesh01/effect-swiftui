# Keep the three illustrated layers. The original meter, buttons and strip mattes
# belong to the landscape layout. Each retained layer has a static position.
.w = 660 | .h = 1440
| .layers |= map(select(.nm == "Character" or .nm == "BG" or .nm == "Layer 4 Outlines")
    | del(.tt, .tp)
    | .ks.p.k |= [.[0] - 238, .[1] + 164]
    | if .nm == "Character" then . else .ks.s.k = [165, 165] end)
