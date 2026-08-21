// ==== 00448a70  role=candidate-formula  FUN_00448a70 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_00448a70(int param_1,int param_2,int param_3,int param_4)

{
  bool bVar1;
  bool bVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  int iVar6;
  int iVar7;
  int iVar8;
  int *unaff_FS_OFFSET;
  uint local_44;
  int local_40;
  void *local_30 [4];
  undefined4 local_20;
  uint local_1c;
  uint local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_005020ac;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_14 = uVar4;
  if ((*(int *)(param_1 + 0x44) == 0) || (param_2 < 1)) goto LAB_00448ec1;
  if (param_3 == 0) {
    FUN_0044d5d0(param_1);
    iVar5 = FUN_004f30a0();
    if (iVar5 < 0) {
      param_2 = 0;
    }
    else {
      FUN_0044d5d0(param_1);
LAB_00448b0f:
      param_2 = FUN_004f30a0();
    }
  }
  else if (param_3 == 1) {
    FUN_0044d7c0(param_1);
    iVar5 = FUN_004f30a0();
    if (-1 < iVar5) {
      FUN_0044d7c0(param_1);
      goto LAB_00448b0f;
    }
    param_2 = 0;
  }
  param_2 = param_2 + param_4;
  iVar5 = FUN_0044dd60(param_1);
  bVar1 = 0 < iVar5;
  if (bVar1) {
    param_2 = 0;
    *(undefined4 *)(param_1 + 0x3c) = 0;
  }
  bVar2 = false;
  if ((_DAT_005a31a4 & 1) == 0) {
    _DAT_005a31a4 = _DAT_005a31a4 | 1;
    local_8 = 0;
    local_1c = 0xf;
    local_20 = 0;
    local_30[0] = (void *)((uint)local_30[0] & 0xffffff00);
    FUN_004029a0("shield",6);
    local_8 = CONCAT31(local_8._1_3_,1);
    DAT_005a31a0 = FUN_0043a9b0(local_30);
    if (0xf < local_1c) {
      operator_delete(local_30[0]);
    }
    local_8 = 0xffffffff;
  }
  cVar3 = FUN_0044bb10(DAT_005a31a0);
  iVar5 = DAT_005a31a0;
  if (cVar3 != '\0') {
    iVar8 = 0;
    bVar1 = true;
    param_2 = 0;
    if (((-1 < DAT_005a31a0) && (*(int **)(param_1 + 0x50) != (int *)0x0)) &&
       (iVar6 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))(uVar4), 0 < iVar6)) {
      do {
        iVar6 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(iVar8);
        if ((iVar6 != 0) && (*(int *)(iVar6 + 0x28) == iVar5)) {
          FUN_0044c630(*(undefined4 *)(iVar6 + 0x24));
          break;
        }
        iVar8 = iVar8 + 1;
        iVar6 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (iVar8 < iVar6);
    }
    bVar2 = true;
  }
  if ((_DAT_005a31a4 & 2) == 0) {
    _DAT_005a31a4 = _DAT_005a31a4 | 2;
    local_8 = 2;
    local_1c = 0xf;
    local_20 = 0;
    local_30[0] = (void *)((uint)local_30[0] & 0xffffff00);
    FUN_004029a0("tf2-UberchargeInvincibility",0x1b);
    local_8 = CONCAT31(local_8._1_3_,3);
    DAT_005a319c = FUN_0043a9b0(local_30);
    if (0xf < local_1c) {
      operator_delete(local_30[0]);
    }
    local_1c = 0xf;
    local_20 = 0;
    local_30[0] = (void *)((uint)local_30[0] & 0xffffff00);
    local_8 = 0xffffffff;
  }
  cVar3 = FUN_0044bb10(DAT_005a319c);
  if (cVar3 != '\0') {
    bVar1 = true;
    param_2 = 0;
    bVar2 = true;
  }
  if (*(int **)(param_1 + 0x50) != (int *)0x0) {
    local_40 = 0;
    iVar5 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < iVar5) {
      do {
        if (bVar2) break;
        iVar5 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(local_40);
        if (((iVar5 != 0) && (iVar8 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28)), iVar8 != 0)) &&
           ((*(int *)(iVar8 + 8) == 2 && (iVar8 = *(int *)(iVar8 + 0x1fc), iVar8 != 0)))) {
          if ((*(int *)(iVar8 + 4) == 5) && (iVar6 = FUN_0044dd60(param_1), iVar6 < 1)) {
            FUN_0044c630(*(undefined4 *)(iVar5 + 0x24));
          }
          else {
            iVar6 = *(int *)(iVar8 + 8);
            local_44 = 0;
            if (*(int *)(iVar8 + 0xc) - iVar6 >> 2 != 0) {
              do {
                iVar6 = *(int *)(iVar6 + local_44 * 4);
                if (iVar6 != 0) {
                  iVar7 = *(int *)(iVar6 + 4);
                  if (iVar7 == 0) {
                    if ((*(int *)(iVar6 + 8) == 10) && (param_3 == 0)) {
                      iVar6 = FUN_004f30a0();
                      param_2 = param_2 + iVar6;
                      if (*(int *)(iVar8 + 4) == 3) {
                        FUN_0044c630(*(undefined4 *)(iVar5 + 0x24));
                      }
                    }
                  }
                  else if (iVar7 == 2) {
                    iVar6 = *(int *)(param_1 + 0x20);
                    iVar7 = FUN_00456c30();
                    if ((iVar7 != 0) && (*(int *)(iVar6 + 0x60) != 0)) {
                      iVar6 = FUN_004314e0();
                      iVar7 = FUN_00448a70(param_2,param_3,0);
                      *(int *)(iVar6 + 0x28) = -iVar7;
                      param_2 = 0;
                      if (*(int *)(iVar6 + 0xc) == 9) {
                        *(undefined4 *)(iVar6 + 0x2c) = *(undefined4 *)(DAT_005a08e0 + 0xc);
                      }
                    }
                  }
                  else if ((iVar7 == 3) && (param_3 == 0)) {
                    if (*(int *)(iVar8 + 4) == 3) {
                      FUN_0044c630(*(undefined4 *)(iVar5 + 0x24));
                    }
                    bVar2 = true;
                    param_2 = 0;
                  }
                }
                iVar6 = *(int *)(iVar8 + 8);
                local_44 = local_44 + 1;
              } while (local_44 < (uint)(*(int *)(iVar8 + 0xc) - iVar6 >> 2));
            }
            iVar8 = *(int *)(iVar8 + 4);
            if (((((iVar8 == 2) || (iVar8 == 8)) || (iVar8 == 9)) ||
                ((iVar8 == 6 && (param_3 == 0)))) && ((0 < param_2 || (!bVar1)))) {
              FUN_0044c630(*(undefined4 *)(iVar5 + 0x24));
            }
          }
        }
        local_40 = local_40 + 1;
        iVar5 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (local_40 < iVar5);
    }
  }
  if (0 < param_2) {
    iVar5 = *(int *)(*(int *)(param_1 + 0x20) + 0x60);
    if (((iVar5 != 0) &&
        (iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)), *(char *)(iVar8 + 0x1aa) != '\0'))
       && (*(int *)(param_1 + 0x6c) != -1)) {
      FUN_00450960(param_1,iVar5);
    }
    FUN_004490e0(-param_2);
  }
LAB_00448ec1:
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_14 ^ (uint)&stack0xfffffffc);
  return;
}



// ==== 004f30a0  role=arg-source  FUN_004f30a0 ====

ulonglong __fastcall FUN_004f30a0(undefined4 param_1,undefined4 param_2)

{
  ulonglong uVar1;
  uint uVar2;
  float fVar3;
  float10 in_ST0;
  uint local_20;
  float fStack_1c;
  
  if (DAT_005a3434 == 0) {
    uVar1 = (ulonglong)ROUND(in_ST0);
    local_20 = (uint)uVar1;
    fStack_1c = (float)(uVar1 >> 0x20);
    fVar3 = (float)in_ST0;
    if ((local_20 != 0) || (fVar3 = fStack_1c, (uVar1 & 0x7fffffff00000000) != 0)) {
      if ((int)fVar3 < 0) {
        uVar1 = uVar1 + (0x80000000 < (uint)-(float)(in_ST0 - (float10)(longlong)uVar1));
      }
      else {
        uVar2 = (uint)(0x80000000 < (uint)(float)(in_ST0 - (float10)(longlong)uVar1));
        uVar1 = CONCAT44((int)fStack_1c - (uint)(local_20 < uVar2),local_20 - uVar2);
      }
    }
    return uVar1;
  }
  return CONCAT44(param_2,(int)in_ST0);
}



