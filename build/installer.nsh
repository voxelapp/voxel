; Voxel dark installer chrome. Included before the MUI pages so the GUI-init hook is picked up.
!define MUI_CUSTOMFUNCTION_GUIINIT voxelGuiInit
Function voxelGuiInit
  SetCtlColors $HWNDPARENT 0xEDEDED 0x0A0A0A
  GetDlgItem $0 $HWNDPARENT 1034
  SetCtlColors $0 0xEDEDED 0x0A0A0A
  GetDlgItem $0 $HWNDPARENT 1037
  SetCtlColors $0 0xEDEDED 0x0A0A0A
  GetDlgItem $0 $HWNDPARENT 1038
  SetCtlColors $0 0x8C8C8C 0x0A0A0A
  GetDlgItem $0 $HWNDPARENT 1039
  ShowWindow $0 0
  GetDlgItem $0 $HWNDPARENT 1045
  ShowWindow $0 0
  FindWindow $1 "#32770" "" $HWNDPARENT
  SetCtlColors $1 0xEDEDED 0x0A0A0A
  GetDlgItem $2 $1 1004
  System::Call 'uxtheme::SetWindowTheme(i $2, w "", w "")'
  SendMessage $2 0x2001 0 0x1C1C1C
  SendMessage $2 0x409 0 0xEDEDED
  GetDlgItem $2 $1 1006
  SetCtlColors $2 0x8C8C8C 0x0A0A0A
  GetDlgItem $2 $1 1016
  SetCtlColors $2 0x8C8C8C 0x0A0A0A
FunctionEnd
