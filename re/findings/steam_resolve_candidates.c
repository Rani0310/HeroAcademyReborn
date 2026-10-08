// ==== 0044c7b0  role=resolve-check-A  FUN_0044c7b0 ====

uint FUN_0044c7b0(int param_1,int param_2,int param_3,char param_4)

{
  undefined4 uVar1;
  uint in_EAX;
  int iVar2;
  int iVar3;
  uint uVar4;
  int iVar5;
  
  if (((-1 < param_2) || (-1 < param_3)) && (*(int *)(param_1 + 0x50) != 0)) {
    iVar5 = 0;
    in_EAX = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < (int)in_EAX) {
      do {
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(iVar5);
        if (((iVar2 != 0) && ((param_2 < 0 || (*(int *)(iVar2 + 0x28) == param_2)))) &&
           ((param_3 < 0 || (*(int *)(iVar2 + 0x58) == param_3)))) {
          if (param_4 == '\0') {
LAB_0044c852:
            uVar4 = FUN_0044c630(*(undefined4 *)(iVar2 + 0x24));
            return uVar4;
          }
          uVar1 = *(undefined4 *)(iVar2 + 0x28);
          iVar3 = FUN_0043a940(uVar1);
          if ((*(int *)(iVar3 + 0x1fc) != 0) &&
             (iVar3 = FUN_0043a940(uVar1), *(char *)(*(int *)(iVar3 + 0x1fc) + 0x22) != '\0'))
          goto LAB_0044c852;
        }
        iVar5 = iVar5 + 1;
        in_EAX = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (iVar5 < (int)in_EAX);
    }
  }
  return in_EAX & 0xffffff00;
}



// ==== 0044c870  role=resolve-check-B  FUN_0044c870 ====

undefined1 FUN_0044c870(int param_1)

{
  undefined4 uVar1;
  char cVar2;
  int iVar3;
  int iVar4;
  int unaff_EDI;
  int local_c;
  undefined1 local_5;
  
  if ((param_1 < 0) || (*(int *)(unaff_EDI + 0x50) == 0)) {
    return 0;
  }
  local_5 = 0;
  local_c = 0;
  iVar3 = (**(code **)(**(int **)(unaff_EDI + 0x50) + 0x48))();
  if (0 < iVar3) {
    do {
      iVar3 = (**(code **)(**(int **)(unaff_EDI + 0x50) + 0x4c))(local_c);
      if (iVar3 != 0) {
        uVar1 = *(undefined4 *)(iVar3 + 0x28);
        iVar4 = FUN_0043a940(uVar1);
        if (*(int *)(iVar4 + 0x1fc) != 0) {
          if (*(int *)(iVar3 + 0x2c) != param_1) {
            iVar4 = FUN_0043a940(uVar1);
            if (*(int *)(*(int *)(iVar4 + 0x1fc) + 4) != 0xb) goto LAB_0044c90f;
          }
          if (*(int *)(iVar3 + 0x2c) == param_1) {
            iVar4 = FUN_0043a940(uVar1);
            if (*(int *)(*(int *)(iVar4 + 0x1fc) + 4) != 10) goto LAB_0044c90f;
          }
          cVar2 = FUN_0044c630(*(undefined4 *)(iVar3 + 0x24));
          if (cVar2 != '\0') {
            local_5 = 1;
          }
        }
      }
LAB_0044c90f:
      local_c = local_c + 1;
      iVar3 = (**(code **)(**(int **)(unaff_EDI + 0x50) + 0x48))();
    } while (local_c < iVar3);
  }
  return local_5;
}



// ==== 004314a0  role=get-or-create-current-result  FUN_004314a0 ====

int FUN_004314a0(void)

{
  int iVar1;
  int in_EAX;
  uint uVar2;
  uint uVar3;
  int *piVar4;
  int unaff_EDI;
  
  if (unaff_EDI < 0) {
    return 0;
  }
  uVar3 = 0;
  uVar2 = *(int *)(in_EAX + 0x54) - *(int *)(in_EAX + 0x50) >> 2;
  if (uVar2 != 0) {
    piVar4 = *(int **)(in_EAX + 0x50);
    do {
      iVar1 = *piVar4;
      if ((iVar1 != 0) && (*(int *)(iVar1 + 4) == unaff_EDI)) {
        return iVar1;
      }
      uVar3 = uVar3 + 1;
      piVar4 = piVar4 + 1;
    } while (uVar3 < uVar2);
  }
  return 0;
}



// ==== 00456b70  role=legality-helper  FUN_00456b70 ====

int __thiscall FUN_00456b70(int param_1,undefined4 param_2,undefined4 param_3)

{
  char cVar1;
  uint uVar2;
  void *pvVar3;
  int iVar4;
  CCObject *this;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fe60c;
  local_10 = *unaff_FS_OFFSET;
  uVar2 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  pvVar3 = operator_new(0x78);
  this = (CCObject *)0x0;
  local_8 = 0;
  if (pvVar3 != (void *)0x0) {
    this = (CCObject *)FUN_00443190(param_1);
  }
  local_8 = 0xffffffff;
  iVar4 = *(int *)(param_1 + 0x44) - *(int *)(param_1 + 0x40) >> 2;
  cVar1 = FUN_00443300(iVar4,param_3);
  if (cVar1 == '\0') {
    cocos2d::CCObject::release(this);
    *unaff_FS_OFFSET = local_10;
    return -1;
  }
  FUN_00436550(uVar2);
  *unaff_FS_OFFSET = local_10;
  return iVar4;
}



// ==== 0044bb10  role=immunity-check  FUN_0044bb10 ====

undefined4 FUN_0044bb10(int param_1)

{
  int iVar1;
  int unaff_EBX;
  int iVar2;
  int unaff_EDI;
  
  iVar2 = 0;
  iVar1 = (**(code **)(**(int **)(unaff_EDI + 0x50) + 0x48))();
  if (0 < iVar1) {
    do {
      iVar1 = (**(code **)(**(int **)(unaff_EDI + 0x50) + 0x4c))(iVar2);
      if (((iVar1 != 0) &&
          (((unaff_EBX < 0 || (unaff_EBX == *(int *)(iVar1 + 0x58))) &&
           (*(int *)(iVar1 + 0x28) == param_1)))) && (*(int *)(iVar1 + 0x30) == 7)) {
        return 1;
      }
      iVar2 = iVar2 + 1;
      iVar1 = (**(code **)(**(int **)(unaff_EDI + 0x50) + 0x48))();
    } while (iVar2 < iVar1);
  }
  return 0;
}



