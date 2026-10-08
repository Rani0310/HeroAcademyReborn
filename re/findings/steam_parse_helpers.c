// ==== 0041d130  role=parse-float-and-store  FUN_0041d130 ====

bool FUN_0041d130(long *param_1)

{
  int *piVar1;
  char *_Str;
  long lVar2;
  int unaff_ESI;
  
  piVar1 = _errno();
  *piVar1 = 0;
  _Str = *(char **)(unaff_ESI + 4);
  if (_Str == (char *)0x0) {
    _Str = &DAT_005a1020;
  }
  lVar2 = strtol(_Str,(char **)0x0,10);
  *param_1 = lVar2;
  piVar1 = _errno();
  return *piVar1 == 0;
}



// ==== 0041d090  role=tag-name-equals  FUN_0041d090 ====

uint __fastcall FUN_0041d090(undefined4 param_1,char *param_2)

{
  char *pcVar1;
  undefined4 *in_EAX;
  char *pcVar2;
  int iVar3;
  
  pcVar2 = (char *)*in_EAX;
  if (pcVar2 == (char *)0x0) {
    pcVar2 = &DAT_005a1020;
    iVar3 = 0;
  }
  else {
    iVar3 = in_EAX[2];
  }
  pcVar1 = pcVar2 + iVar3;
  for (; pcVar2 != pcVar1; pcVar2 = pcVar2 + 1) {
    if (*param_2 == '\0') goto LAB_0041d0c5;
    if (*param_2 != *pcVar2) goto LAB_0041d0d3;
    param_2 = param_2 + 1;
  }
  if (*param_2 == '\0') {
LAB_0041d0c5:
    if (*pcVar2 == '\0') {
      return CONCAT31((int3)((uint)pcVar2 >> 8),1);
    }
  }
LAB_0041d0d3:
  return (uint)pcVar2 & 0xffffff00;
}



// ==== 0041d020  role=parse-int-and-store  FUN_0041d020 ====

bool __thiscall FUN_0041d020(int param_1,long *param_2)

{
  int in_EAX;
  int iVar1;
  int *piVar2;
  long lVar3;
  char *_Str;
  
  if (param_1 == 0) {
    iVar1 = *(int *)(in_EAX + 0x20);
  }
  else {
    iVar1 = FUN_0041cf10(in_EAX);
  }
  if (iVar1 == 0) {
    return false;
  }
  piVar2 = _errno();
  *piVar2 = 0;
  _Str = *(char **)(iVar1 + 4);
  if (_Str == (char *)0x0) {
    _Str = &DAT_005a1020;
  }
  lVar3 = strtol(_Str,(char **)0x0,10);
  *param_2 = lVar3;
  piVar2 = _errno();
  return *piVar2 == 0;
}



