// ==== 0044d5d0  role=physical-mitigation  FUN_0044d5d0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

float10 FUN_0044d5d0(int param_1)

{
  int *piVar1;
  int iVar2;
  int iVar3;
  int local_14;
  int local_c;
  float local_8;
  
  iVar3 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_8 = *(float *)(iVar3 + 0x138);
  if (*(int *)(param_1 + 0x50) != 0) {
    local_c = 0;
    iVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < iVar3) {
      do {
        iVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(local_c);
        if (iVar3 != 0) {
          iVar3 = *(int *)(iVar3 + 0x28);
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if ((iVar3 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar3)) goto LAB_0044d6ad;
            iVar3 = *(int *)(DAT_0059f35c + iVar3 * 4);
          }
          else {
            iVar3 = *(int *)(DAT_0059f35c + *(int *)(local_14 + 0x10) * 4);
          }
          if (((iVar3 != 0) && (*(int *)(iVar3 + 8) - 1U < 2)) && (*(int *)(iVar3 + 0x1fc) != 0)) {
            local_8 = (float)(int)local_8;
            FUN_0048ce00(0x3f800000);
            local_8 = (float)FUN_004f30a0();
          }
        }
LAB_0044d6ad:
        local_c = local_c + 1;
        iVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (local_c < iVar3);
    }
  }
  FUN_00447b90(param_1,3,&local_8);
  piVar1 = *(int **)(*(int *)(param_1 + 0x20) + 0x9c);
  iVar3 = piVar1[4];
  if (*(int *)(iVar3 + 0xa8c) < 0) {
    (**(code **)(*piVar1 + 0xec))();
    iVar3 = FUN_004a9b20();
  }
  else {
    iVar2 = *(int *)(iVar3 + 0xa88);
    iVar3 = *(int *)(iVar3 + 0xa8c);
    if ((((iVar2 < 0) || (DAT_005a0948 - DAT_005a0944 >> 2 <= iVar2)) ||
        ((*(int *)(DAT_005a0944 + iVar2 * 4) == 0 ||
         ((iVar3 < 0 ||
          (iVar2 = *(int *)(DAT_005a0944 + iVar2 * 4),
          *(int *)(iVar2 + 0x30) - *(int *)(iVar2 + 0x2c) >> 2 <= iVar3)))))) ||
       (iVar3 = *(int *)(*(int *)(iVar2 + 0x2c) + iVar3 * 4), iVar3 == 0)) {
      iVar3 = 0;
    }
    else {
      iVar3 = *(int *)(iVar3 + 0x40);
    }
  }
  if ((*(int *)(*(int *)(param_1 + 0x20) + 0x9c) == *(int *)(param_1 + 0x44)) &&
     (*(int *)(iVar3 + 0x20) != 0)) {
    iVar3 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    FUN_0048b1e0(1,&local_8,*(undefined4 *)(iVar3 + 0x15c));
  }
  if (1.0 < (float)(int)local_8 * (float)_DAT_0052c1a8) {
    return (float10)1.0;
  }
  return (float10)((float)(int)local_8 * (float)_DAT_0052c1a8);
}



// ==== 0044d7c0  role=magic-mitigation  FUN_0044d7c0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

float10 FUN_0044d7c0(int param_1)

{
  int *piVar1;
  int iVar2;
  int iVar3;
  int local_14;
  int local_c;
  float local_8;
  
  iVar3 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_8 = *(float *)(iVar3 + 0x13c);
  if (*(int *)(param_1 + 0x50) != 0) {
    local_c = 0;
    iVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < iVar3) {
      do {
        iVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(local_c);
        if (iVar3 != 0) {
          iVar3 = *(int *)(iVar3 + 0x28);
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if ((iVar3 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar3)) goto LAB_0044d89d;
            iVar3 = *(int *)(DAT_0059f35c + iVar3 * 4);
          }
          else {
            iVar3 = *(int *)(DAT_0059f35c + *(int *)(local_14 + 0x10) * 4);
          }
          if (((iVar3 != 0) && (*(int *)(iVar3 + 8) - 1U < 2)) && (*(int *)(iVar3 + 0x1fc) != 0)) {
            local_8 = (float)(int)local_8;
            FUN_0048ce00(0x3f800000);
            local_8 = (float)FUN_004f30a0();
          }
        }
LAB_0044d89d:
        local_c = local_c + 1;
        iVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (local_c < iVar3);
    }
  }
  FUN_00447b90(param_1,4,&local_8);
  piVar1 = *(int **)(*(int *)(param_1 + 0x20) + 0x9c);
  iVar3 = piVar1[4];
  if (*(int *)(iVar3 + 0xa8c) < 0) {
    (**(code **)(*piVar1 + 0xec))();
    iVar3 = FUN_004a9b20();
  }
  else {
    iVar2 = *(int *)(iVar3 + 0xa88);
    iVar3 = *(int *)(iVar3 + 0xa8c);
    if ((((iVar2 < 0) || (DAT_005a0948 - DAT_005a0944 >> 2 <= iVar2)) ||
        ((*(int *)(DAT_005a0944 + iVar2 * 4) == 0 ||
         ((iVar3 < 0 ||
          (iVar2 = *(int *)(DAT_005a0944 + iVar2 * 4),
          *(int *)(iVar2 + 0x30) - *(int *)(iVar2 + 0x2c) >> 2 <= iVar3)))))) ||
       (iVar3 = *(int *)(*(int *)(iVar2 + 0x2c) + iVar3 * 4), iVar3 == 0)) {
      iVar3 = 0;
    }
    else {
      iVar3 = *(int *)(iVar3 + 0x40);
    }
  }
  if ((*(int *)(*(int *)(param_1 + 0x20) + 0x9c) == *(int *)(param_1 + 0x44)) &&
     (*(int *)(iVar3 + 0x20) != 0)) {
    iVar3 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    FUN_0048b1e0(9,&local_8,*(undefined4 *)(iVar3 + 0x15c));
  }
  if (1.0 < (float)(int)local_8 * (float)_DAT_0052c1a8) {
    return (float10)1.0;
  }
  return (float10)((float)(int)local_8 * (float)_DAT_0052c1a8);
}



