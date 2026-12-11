# Horse motion reference and isometric mounted art

The user supplied `Full_Pack.zip` as a motion reference. Inspection found 343 PNG
files, including riding, leading, jumping and rearing sheets in several coats
and saddle variants. The representative riding sheet is 880×1152 RGBA. Its
pixel-art horses show side and front/back views. The game uses a hand-painted
2D isometric view; the source pixels cannot be rotated into its diagonal views
because the hidden horse and rider surfaces do not exist in those drawings.

Use the reference for hoof contact, gait order, head pitch, mane/tail lag and
rider response. Draw the game sprites afresh at the fixed camera. The ZIP has
no license or attribution file; do not copy its pixels into a commercial build
without confirming provenance and usage terms.

## Mounted production contract

- Directions: E, SE, S, SW, W, NW, N, NE, no mirrored shortcuts.
- Run: eight individually painted phases per direction, 14 fps, cycling only
  when the actor moves. Idle uses a grounded pose rather than advancing run.
- Atlas: eight columns by eight rows; 192×192 cells; hoof pivot (96,178).
- All characters and mount coats share the same ground origin, camera and
  silhouette scale. Maintain transparent cell borders.
- Rider poses must show bent knees and feet in stirrups, with hands and torso
  following the saddle. Paint far leg, horse/saddle, torso and near leg in a
  consistent occlusion order when modular layers are introduced.
- The two full-composition Cái Bang pilot atlases are an animation and camera
  reference. They are not proof that the other 16 skins, Bạch Long, armor and
  weapons have interchangeable mounted art.

For all 17 identities, the next production unit is a dedicated eight-direction
seated rider with compatible gait phases and costume/weapon attachment points.
Review each identity at game scale before replacing the legacy stand-and-clip
path. Never turn a side-view source into an isometric asset by shearing, scaling
or mirroring it.
