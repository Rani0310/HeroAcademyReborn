// ==== 00448600  called by the 0x30==9/10 branch with field +0x174 ====

int FUN_00448600(void)

{
  code *pcVar1;
  char cVar2;
  char cVar3;
  undefined4 uVar4;
  int iVar5;
  int unaff_ESI;
  
  if (*(int *)(unaff_ESI + 0x30) != 9) {
    return 0;
  }
  uVar4 = FUN_004f30a0();
  iVar5 = FUN_004490e0(uVar4);
  if (((0 < iVar5) && (0 < *(int *)(unaff_ESI + 0x38))) && (*(int *)(unaff_ESI + 0x30) != 2)) {
    cVar2 = FUN_004433d0();
    pcVar1 = *(code **)(*(int *)(unaff_ESI + 0x18) + 0x18);
    *(undefined4 *)(unaff_ESI + 0x30) = 2;
    cVar3 = (*pcVar1)();
    if (cVar3 != '\0') {
      cVar3 = FUN_004433d0();
      if (cVar3 == '\0') {
        if (cVar2 != '\0') {
          (**(code **)(**(int **)(unaff_ESI + 0x20) + 0x20))();
        }
      }
      else if (cVar2 == '\0') {
        (**(code **)(**(int **)(unaff_ESI + 0x20) + 0x1c))();
        return iVar5;
      }
    }
  }
  return iVar5;
}



// ==== 004490e0  HP pool mutator (damage AND healing) ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

int FUN_004490e0(int param_1)

{
  int in_EAX;
  int iVar1;
  int iVar2;
  int iVar3;
  
  iVar1 = FUN_0043a940(*(undefined4 *)(in_EAX + 0x28));
  if (iVar1 == 0) {
    return 0;
  }
  iVar1 = *(int *)(in_EAX + 0x38);
  FUN_00436ff0((float)param_1 / (float)_DAT_0052c258 + (float)_DAT_0052c130);
  iVar2 = FUN_004f30a0();
  iVar2 = iVar1 - iVar2;
  iVar3 = FUN_0044dbf0(in_EAX,0);
  if (iVar3 < iVar2) {
    FUN_00449180(iVar3);
    return *(int *)(in_EAX + 0x38) - iVar1;
  }
  if (iVar2 < 1) {
    FUN_00449180(0);
    return *(int *)(in_EAX + 0x38) - iVar1;
  }
  FUN_00449180(iVar2);
  return *(int *)(in_EAX + 0x38) - iVar1;
}



// ==== 0044dfb0  what FUN_0044dfb0 returns (branch condition) ====

float10 FUN_0044dfb0(void)

{
  int iVar1;
  int iVar2;
  int unaff_ESI;
  
  iVar1 = FUN_0044dbf0(unaff_ESI,0);
  if (iVar1 < 1) {
    return (float10)0;
  }
  iVar1 = *(int *)(unaff_ESI + 0x38);
  iVar2 = FUN_0044dbf0(unaff_ESI,0);
  return (float10)((float)iVar1 / (float)iVar2);
}



