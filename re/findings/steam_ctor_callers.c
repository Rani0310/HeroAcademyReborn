// ==== 0042a050  role=post-init-hook  FUN_0042a050 ====

void FUN_0042a050(int param_1)

{
  uint uVar1;
  uint *puVar2;
  char cVar3;
  int iVar4;
  int iVar5;
  undefined4 *puVar6;
  undefined4 uVar7;
  uint uVar8;
  int iVar9;
  int *piVar10;
  undefined8 local_20;
  int local_14;
  float local_10;
  float local_c;
  
  iVar5 = *(int *)(param_1 + 4);
  if (((-1 < iVar5) && (iVar5 < *(int *)(DAT_0059edb8 + 0x44) - *(int *)(DAT_0059edb8 + 0x40) >> 2))
     && (iVar5 = *(int *)(*(int *)(DAT_0059edb8 + 0x40) + iVar5 * 4), iVar5 != 0)) {
    *(undefined4 *)(param_1 + 8) = *(undefined4 *)(iVar5 + 0x30);
    local_14 = iVar5;
    iVar4 = FUN_0044dbf0(iVar5,0);
    if (iVar4 < 1) {
      local_10 = 0.0;
    }
    else {
      local_10 = *(float *)(iVar5 + 0x38);
      local_c = (float)(int)local_10;
      iVar4 = FUN_0044dbf0(iVar5,0);
      local_10 = local_c / (float)iVar4;
    }
    *(float *)(param_1 + 0x10) = local_10;
    iVar4 = FUN_0044dbf0(iVar5,0);
    if (iVar4 < 1) {
      local_10 = 0.0;
    }
    else {
      local_10 = (float)FUN_0044dbf0(iVar5,0);
      local_20 = (double)(int)local_10;
      iVar4 = FUN_0044dbf0(iVar5,1);
      local_10 = (float)local_20 / (float)iVar4;
    }
    piVar10 = (int *)(param_1 + 0x38);
    uVar8 = 0;
    *(float *)(param_1 + 0xd0) = local_10;
    uVar1 = *(uint *)(param_1 + 0x48);
    iVar4 = *piVar10;
    if (uVar1 != 0) {
      if (((int)uVar1 < 0) && (uVar1 != 0)) {
        iVar9 = (-uVar1 - 1 >> 5) * -4 + -4;
      }
      else {
        iVar9 = (uVar1 >> 5) * 4;
      }
      iVar4 = iVar4 + iVar9;
      uVar8 = uVar1 & 0x1f;
    }
    FUN_00409480(piVar10,&local_20,*piVar10,0,iVar4,uVar8);
    FUN_004092d0();
    puVar2 = (uint *)*piVar10;
    local_20 = (double)((ulonglong)local_20 & 0xffffffff);
    if (*(int *)(iVar5 + 0x30) == 9) {
      *puVar2 = *puVar2 | 2;
    }
    else {
      *puVar2 = *puVar2 & 0xfffffffd;
    }
    piVar10 = *(int **)(iVar5 + 0x50);
    local_c = 0.0;
    if (piVar10 != (int *)0x0) {
      local_10 = 0.0;
      iVar4 = (**(code **)(*piVar10 + 0x48))();
      if (0 < iVar4) {
        do {
          iVar4 = (**(code **)(*piVar10 + 0x4c))(local_10);
          local_20 = (double)CONCAT44(iVar4,(undefined4)local_20);
          if (iVar4 != 0) {
            uVar7 = *(undefined4 *)(iVar4 + 0x28);
            iVar5 = FUN_0043a940(uVar7);
            if ((*(int *)(iVar5 + 0x1fc) != 0) &&
               (iVar5 = FUN_0043a940(uVar7), *(int *)(*(int *)(iVar5 + 0x1fc) + 0x18) != -1)) {
              FUN_0043a940(uVar7);
              puVar6 = (undefined4 *)FUN_00407ad0();
              *(uint *)*puVar6 = *(uint *)*puVar6 | 1 << ((byte)puVar6[1] & 0x1f);
            }
            uVar7 = *(undefined4 *)(local_20._4_4_ + 0x28);
            iVar4 = FUN_0043a940(uVar7);
            iVar5 = local_14;
            if ((*(int *)(iVar4 + 0x1fc) != 0) &&
               (iVar4 = FUN_0043a940(uVar7), iVar5 = local_14,
               *(char *)(*(int *)(iVar4 + 0x1fc) + 0x24) != '\0')) {
              local_c = (float)((int)local_c + 1);
            }
          }
          local_10 = (float)((int)local_10 + 1);
          iVar4 = (**(code **)(*piVar10 + 0x48))();
        } while ((int)local_10 < iVar4);
      }
    }
    iVar4 = *(int *)(iVar5 + 0x30);
    if (((iVar4 != 10) && (iVar4 != 9)) && (iVar4 == 2)) {
      iVar4 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28));
      if ((*(int *)(iVar4 + 0x1fc) != 0) && (*(int *)(*(int *)(iVar4 + 0x1fc) + 0x18) != -1)) {
        puVar6 = (undefined4 *)FUN_00407ad0();
        *(uint *)*puVar6 = *(uint *)*puVar6 | 1 << ((byte)puVar6[1] & 0x1f);
      }
    }
    *(undefined4 *)(param_1 + 0x60) = *(undefined4 *)(iVar5 + 100);
    *(undefined4 *)(param_1 + 0x18) = *(undefined4 *)(iVar5 + 0x48);
    *(undefined4 *)(param_1 + 0x1c) = *(undefined4 *)(iVar5 + 0x4c);
    cVar3 = FUN_0044fe60();
    if (cVar3 != '\0') {
      **(uint **)(param_1 + 0x6c) = **(uint **)(param_1 + 0x6c) | 1;
      local_c = (float)((int)local_c + 1);
    }
    *(int *)(param_1 + 0xac) = *(int *)(param_1 + 0x60) + (int)local_c;
    *(undefined4 *)(param_1 + 0x98) = *(undefined4 *)(iVar5 + 0x54);
    uVar7 = FUN_0044bce0();
    *(undefined4 *)(param_1 + 0xc4) = uVar7;
  }
  return;
}



// ==== 00435780  role=CandidateAction-caller  FUN_00435780 ====

void FUN_00435780(int param_1,int *param_2)

{
  uint uVar1;
  int iVar2;
  int iVar3;
  CCObject *this;
  undefined4 uVar4;
  int *unaff_EBX;
  int *unaff_FS_OFFSET;
  undefined4 uVar5;
  undefined1 auStack_50 [4];
  CCObject *local_4c;
  int local_48;
  undefined4 local_44;
  undefined4 local_40;
  int local_3c;
  void *local_38 [4];
  undefined4 local_28;
  uint local_24;
  uint local_1c;
  int local_14;
  undefined1 *puStack_10;
  undefined4 local_c;
  
  local_c = 0xffffffff;
  puStack_10 = &LAB_004fe764;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)auStack_50;
  uVar1 = DAT_00590580 ^ (uint)&stack0xffffffa8;
  *unaff_FS_OFFSET = (int)&local_14;
  local_48 = param_1;
  FUN_00479050(uVar1);
  iVar2 = FUN_0048b180();
  if (iVar2 == 0) {
    local_3c = -1;
  }
  else {
    local_3c = *(int *)(iVar2 + 0xc);
  }
  iVar3 = FUN_0048b180();
  iVar2 = local_48;
  if (iVar3 == 0) {
    local_44 = 0xffffffff;
  }
  else {
    local_44 = *(undefined4 *)(iVar3 + 0x10);
  }
  if (((*param_2 != *unaff_EBX) || (param_2[1] != unaff_EBX[1])) && (local_3c == 10)) {
    iVar3 = *(int *)(local_48 + 0x14);
    if (((int)local_4c < 0) ||
       (*(int *)(iVar3 + 0x44) - *(int *)(iVar3 + 0x40) >> 2 <= (int)local_4c)) {
      iVar3 = 0;
    }
    else {
      iVar3 = *(int *)(*(int *)(iVar3 + 0x40) + (int)local_4c * 4);
    }
    local_4c = operator_new(0xcc);
    local_c = 0;
    if (local_4c == (void *)0x0) {
      this = (CCObject *)0x0;
    }
    else {
      this = (CCObject *)FUN_0042a580(*(undefined4 *)(iVar2 + 0x14),0);
    }
    local_c = 0xffffffff;
    local_24 = 0xf;
    local_28 = 0;
    local_38[0] = (void *)((uint)local_38[0] & 0xffffff00);
    FUN_004029a0("TrainHazard",0xb);
    local_c = 1;
    uVar5 = *(undefined4 *)(iVar3 + 0x2c);
    uVar4 = FUN_0043a9b0(local_38);
    local_4c = (CCObject *)FUN_00456b70(uVar4,uVar5);
    local_c = 0xffffffff;
    if (0xf < local_24) {
      operator_delete(local_38[0]);
    }
    local_40 = 2;
    FUN_0042ace0(8,&local_44);
    *(int *)(this + 0x2c) = *unaff_EBX;
    *(int *)(this + 0x30) = unaff_EBX[1];
    this[0xc4] = (CCObject)0x1;
    local_4c = this;
    FUN_0042bb40();
    if (this[0x19] == (CCObject)0x0) {
      FUN_00436550();
    }
    else {
      cocos2d::CCObject::release(this);
    }
  }
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)auStack_50);
  return;
}



// ==== 004570c0  role=CandidateAction-caller  FUN_004570c0 ====

void FUN_004570c0(int param_1,int param_2)

{
  bool bVar1;
  bool bVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  undefined4 *puVar6;
  undefined4 **ppuVar7;
  undefined4 *puVar8;
  int iVar9;
  int iVar10;
  int *unaff_FS_OFFSET;
  undefined4 local_2c;
  undefined4 local_28;
  void *local_24;
  int local_20;
  undefined4 *local_1c;
  int local_18;
  undefined4 *local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004ff438;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  iVar9 = 0;
  local_18 = 0;
  iVar5 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x48))(uVar4);
  if (0 < iVar5) {
    do {
      iVar5 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x4c))(iVar9);
      if (iVar5 != 0) {
        iVar10 = 0;
        iVar9 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x48))();
        if (0 < iVar9) {
          do {
            iVar9 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x4c))(iVar10);
            if (iVar9 != 0) {
              FUN_00450610(param_2);
            }
            iVar10 = iVar10 + 1;
            iVar9 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x48))();
          } while (iVar10 < iVar9);
        }
        iVar9 = *(int *)(iVar5 + 0x28);
        cVar3 = *(char *)((int)DAT_0059f370[1] + 0x15);
        puVar6 = (undefined4 *)DAT_0059f370[1];
        local_14 = DAT_0059f370;
        while (puVar8 = puVar6, cVar3 == '\0') {
          if ((int)puVar8[3] < iVar9) {
            puVar6 = (undefined4 *)puVar8[2];
            puVar8 = local_14;
          }
          else {
            puVar6 = (undefined4 *)*puVar8;
          }
          cVar3 = *(char *)((int)puVar6 + 0x15);
          local_14 = puVar8;
        }
        if ((local_14 == DAT_0059f370) || (iVar9 < (int)local_14[3])) {
          local_1c = DAT_0059f370;
          ppuVar7 = &local_1c;
        }
        else {
          ppuVar7 = &local_14;
        }
        if (*ppuVar7 == DAT_0059f370) {
          if ((iVar9 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar9)) goto LAB_00457442;
          puVar6 = *(undefined4 **)(DAT_0059f35c + iVar9 * 4);
        }
        else {
          puVar6 = *(undefined4 **)(DAT_0059f35c + (*ppuVar7)[4] * 4);
        }
        local_14 = puVar6;
        if (puVar6 != (undefined4 *)0x0) {
          iVar9 = *(int *)(param_2 + 0x1c);
          iVar10 = *(int *)(iVar5 + 0x20);
          if (((((-1 < iVar9) && (iVar9 < *(int *)(iVar10 + 0x44) - *(int *)(iVar10 + 0x40) >> 2))
               && (*(int *)(*(int *)(iVar10 + 0x40) + iVar9 * 4) != 0)) &&
              ((-1 < iVar9 && (iVar9 < *(int *)(iVar10 + 0x44) - *(int *)(iVar10 + 0x40) >> 2)))) &&
             (iVar9 = *(int *)(*(int *)(iVar10 + 0x40) + iVar9 * 4), iVar9 != 0)) {
            iVar10 = *(int *)(iVar9 + 0x2c);
            if ((*(char *)(puVar6 + 0x7b) == '\0') || (iVar10 != *(int *)(iVar5 + 0x2c))) {
              bVar1 = false;
            }
            else {
              bVar1 = true;
            }
            if ((*(char *)((int)puVar6 + 0x1ed) == '\0') || (iVar10 == *(int *)(iVar5 + 0x2c))) {
              bVar2 = false;
            }
            else {
              bVar2 = true;
            }
            iVar9 = *(int *)(iVar9 + 0x20);
            if ((iVar10 < 0) || (*(int *)(iVar9 + 0x34) - *(int *)(iVar9 + 0x30) >> 2 <= iVar10)) {
              iVar9 = 0;
            }
            else {
              iVar9 = *(int *)(*(int *)(iVar9 + 0x30) + iVar10 * 4);
            }
            if ((((*(int *)(iVar9 + 0x18) == 1) && (*(int *)(param_2 + 200) == 1)) &&
                ((bVar1 || (bVar2)))) &&
               ((((cVar3 = FUN_0044bb10(puVar6[0x7a]), cVar3 == '\0' &&
                  (*(int *)(iVar5 + 0x30) != 9)) && (*(int *)(iVar5 + 0x30) != 10)) &&
                (iVar9 = FUN_00456b70(puVar6[0x7a],*(undefined4 *)(iVar5 + 0x2c)), puVar6 = local_14
                , local_20 = iVar9, -1 < iVar9)))) {
              iVar10 = FUN_00456c30();
              if (iVar10 == 0) goto LAB_00457442;
              *(undefined4 *)(iVar10 + 0x58) = *(undefined4 *)(iVar5 + 0x24);
              local_24 = operator_new(0xcc);
              iVar10 = 0;
              local_8 = 0;
              if (local_24 != (void *)0x0) {
                iVar10 = FUN_0042a580(*(undefined4 *)(iVar5 + 0x20),0);
                iVar9 = local_20;
              }
              local_8 = 0xffffffff;
              FUN_0042ac90(iVar9,6);
              *(undefined1 *)(iVar10 + 0xc4) = 1;
              FUN_00431630(iVar10);
              puVar6 = local_14;
            }
            if ((*(char *)((int)puVar6 + 0x19f) != '\0') || (*(char *)(puVar6 + 0x68) != '\0')) {
              iVar9 = *(int *)(iVar5 + 0x6c);
              iVar10 = *(int *)(iVar5 + 0x20);
              if ((-1 < iVar9) &&
                 ((iVar9 < *(int *)(iVar10 + 0x44) - *(int *)(iVar10 + 0x40) >> 2 &&
                  (iVar9 = *(int *)(*(int *)(iVar10 + 0x40) + iVar9 * 4), iVar9 != 0)))) {
                local_14 = (undefined4 *)0xffffffff;
                if ((*(char *)((int)puVar6 + 0x19f) != '\0') &&
                   (*(int *)(iVar5 + 0x2c) != *(int *)(iVar9 + 0x2c))) {
                  local_14 = (undefined4 *)&DAT_00000004;
                }
                if ((*(char *)(puVar6 + 0x68) == '\0') ||
                   (*(int *)(iVar5 + 0x2c) != *(int *)(iVar9 + 0x2c))) {
                  if (local_14 == (undefined4 *)0xffffffff) goto LAB_00457442;
                }
                else {
                  local_14 = (undefined4 *)0x5;
                }
                local_24 = operator_new(0xcc);
                local_8 = 1;
                if (local_24 == (void *)0x0) {
                  iVar5 = 0;
                }
                else {
                  iVar5 = FUN_0042a580(*(undefined4 *)(iVar5 + 0x20),0);
                }
                local_8 = 0xffffffff;
                *(undefined4 *)(iVar5 + 0x44) = *(undefined4 *)(iVar9 + 0x24);
                local_2c = *(undefined4 *)(iVar9 + 0x48);
                local_28 = *(undefined4 *)(iVar9 + 0x4c);
                FUN_0042ace0(local_14,&local_2c);
                *(undefined1 *)(iVar5 + 0xc4) = 1;
                FUN_00431630(iVar5);
              }
            }
          }
        }
      }
LAB_00457442:
      iVar9 = local_18 + 1;
      local_18 = iVar9;
      iVar5 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x48))();
    } while (iVar9 < iVar5);
  }
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 00450610  role=CandidateAction-caller  FUN_00450610 ====

void __thiscall FUN_00450610(int param_1,int param_2)

{
  bool bVar1;
  bool bVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  undefined4 *puVar6;
  undefined4 **ppuVar7;
  undefined4 *puVar8;
  void *pvVar9;
  int iVar10;
  int *unaff_FS_OFFSET;
  undefined4 *local_18;
  undefined4 *local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fe648;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  iVar10 = 0;
  iVar5 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))(uVar4);
  if (0 < iVar5) {
    do {
      iVar5 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(iVar10);
      if (iVar5 != 0) {
        FUN_00450610(param_2);
      }
      iVar10 = iVar10 + 1;
      iVar5 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    } while (iVar10 < iVar5);
  }
  iVar5 = *(int *)(param_1 + 0x28);
  cVar3 = *(char *)((int)DAT_0059f370[1] + 0x15);
  puVar6 = (undefined4 *)DAT_0059f370[1];
  local_14 = DAT_0059f370;
  while (puVar8 = puVar6, cVar3 == '\0') {
    if ((int)puVar8[3] < iVar5) {
      puVar6 = (undefined4 *)puVar8[2];
      puVar8 = local_14;
    }
    else {
      puVar6 = (undefined4 *)*puVar8;
    }
    cVar3 = *(char *)((int)puVar6 + 0x15);
    local_14 = puVar8;
  }
  if ((local_14 == DAT_0059f370) || (iVar5 < (int)local_14[3])) {
    local_18 = DAT_0059f370;
    ppuVar7 = &local_18;
  }
  else {
    ppuVar7 = &local_14;
  }
  if (*ppuVar7 == DAT_0059f370) {
    if ((iVar5 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar5)) goto LAB_0045094b;
    puVar6 = *(undefined4 **)(DAT_0059f35c + iVar5 * 4);
  }
  else {
    puVar6 = *(undefined4 **)(DAT_0059f35c + (*ppuVar7)[4] * 4);
  }
  if (puVar6 != (undefined4 *)0x0) {
    iVar5 = *(int *)(param_2 + 0x1c);
    iVar10 = *(int *)(param_1 + 0x20);
    if (((((-1 < iVar5) && (iVar5 < *(int *)(iVar10 + 0x44) - *(int *)(iVar10 + 0x40) >> 2)) &&
         (*(int *)(*(int *)(iVar10 + 0x40) + iVar5 * 4) != 0)) &&
        ((-1 < iVar5 && (iVar5 < *(int *)(iVar10 + 0x44) - *(int *)(iVar10 + 0x40) >> 2)))) &&
       (iVar5 = *(int *)(*(int *)(iVar10 + 0x40) + iVar5 * 4), iVar5 != 0)) {
      iVar10 = *(int *)(iVar5 + 0x2c);
      if ((*(char *)(puVar6 + 0x7b) == '\0') || (iVar10 != *(int *)(param_1 + 0x2c))) {
        bVar1 = false;
      }
      else {
        bVar1 = true;
      }
      if ((*(char *)((int)puVar6 + 0x1ed) == '\0') || (iVar10 == *(int *)(param_1 + 0x2c))) {
        bVar2 = false;
      }
      else {
        bVar2 = true;
      }
      iVar5 = *(int *)(iVar5 + 0x20);
      if ((iVar10 < 0) || (*(int *)(iVar5 + 0x34) - *(int *)(iVar5 + 0x30) >> 2 <= iVar10)) {
        iVar5 = 0;
      }
      else {
        iVar5 = *(int *)(*(int *)(iVar5 + 0x30) + iVar10 * 4);
      }
      if ((((*(int *)(iVar5 + 0x18) == 1) && (*(int *)(param_2 + 200) == 1)) && ((bVar1 || (bVar2)))
          ) && ((((local_14 = puVar6, cVar3 = FUN_0044bb10(puVar6[0x7a]), cVar3 == '\0' &&
                  (*(int *)(param_1 + 0x30) != 9)) && (*(int *)(param_1 + 0x30) != 10)) &&
                (puVar8 = (undefined4 *)FUN_00456b70(puVar6[0x7a],*(undefined4 *)(param_1 + 0x2c)),
                puVar6 = local_14, local_18 = puVar8, -1 < (int)puVar8)))) {
        iVar5 = FUN_00456c30();
        iVar10 = 0;
        if (iVar5 == 0) goto LAB_0045094b;
        *(undefined4 *)(iVar5 + 0x58) = *(undefined4 *)(param_1 + 0x24);
        pvVar9 = operator_new(0xcc);
        local_8 = 0;
        if (pvVar9 != (void *)0x0) {
          iVar10 = FUN_0042a580(*(undefined4 *)(param_1 + 0x20),0);
          puVar8 = local_18;
        }
        local_8 = 0xffffffff;
        FUN_0042ac90(puVar8,6);
        *(undefined1 *)(iVar10 + 0xc4) = 1;
        FUN_00431630(iVar10);
        puVar6 = local_14;
      }
      if ((*(char *)((int)puVar6 + 0x19f) != '\0') || (*(char *)(puVar6 + 0x68) != '\0')) {
        iVar5 = *(int *)(param_1 + 0x6c);
        iVar10 = *(int *)(param_1 + 0x20);
        if ((-1 < iVar5) &&
           ((iVar5 < *(int *)(iVar10 + 0x44) - *(int *)(iVar10 + 0x40) >> 2 &&
            (iVar5 = *(int *)(*(int *)(iVar10 + 0x40) + iVar5 * 4), iVar5 != 0)))) {
          local_14 = (undefined4 *)0xffffffff;
          if ((*(char *)((int)puVar6 + 0x19f) != '\0') &&
             (*(int *)(param_1 + 0x2c) != *(int *)(iVar5 + 0x2c))) {
            local_14 = (undefined4 *)0x4;
          }
          if ((*(char *)(puVar6 + 0x68) == '\0') ||
             (*(int *)(param_1 + 0x2c) != *(int *)(iVar5 + 0x2c))) {
            if (local_14 == (undefined4 *)0xffffffff) goto LAB_0045094b;
          }
          else {
            local_14 = (undefined4 *)0x5;
          }
          pvVar9 = operator_new(0xcc);
          local_8 = 1;
          if (pvVar9 == (void *)0x0) {
            iVar5 = 0;
          }
          else {
            iVar5 = FUN_0042a580(*(undefined4 *)(param_1 + 0x20),0);
          }
          local_8 = 0xffffffff;
          FUN_0042ac90(*(undefined4 *)(param_1 + 0x24),local_14);
          *(undefined1 *)(iVar5 + 0xc4) = 1;
          FUN_00431630(iVar5);
        }
      }
    }
  }
LAB_0045094b:
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 0045a510  role=CandidateAction-caller  FUN_0045a510 ====

void FUN_0045a510(int param_1)

{
  bool bVar1;
  bool bVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  int iVar6;
  int iVar7;
  void *pvVar8;
  int *unaff_FS_OFFSET;
  int local_20;
  int local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_00502a9c;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  if (*(int *)(*(int *)(param_1 + 0x54) + -4) != 0) {
    local_18 = 0;
    iVar5 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x48))(uVar4);
    if (0 < iVar5) {
      do {
        iVar5 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x4c))(local_18);
        if (iVar5 != 0) {
          iVar6 = *(int *)(iVar5 + 0x28);
          FUN_0043ab00();
          if (local_20 == DAT_0059f370) {
            if ((iVar6 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar6)) break;
            iVar6 = *(int *)(DAT_0059f35c + iVar6 * 4);
          }
          else {
            iVar6 = *(int *)(DAT_0059f35c + *(int *)(local_20 + 0x10) * 4);
          }
          if (iVar6 == 0) break;
          if ((*(char *)(iVar6 + 0x1ec) == '\0') ||
             (*(int *)(iVar5 + 0x2c) != *(int *)(param_1 + 0x28))) {
            bVar1 = false;
          }
          else {
            bVar1 = true;
          }
          if ((*(char *)(iVar6 + 0x1ed) == '\0') ||
             (*(int *)(iVar5 + 0x2c) == *(int *)(param_1 + 0x28))) {
            bVar2 = false;
          }
          else {
            bVar2 = true;
          }
          if ((bVar1) || (bVar2)) {
            cVar3 = FUN_0044bb10(*(undefined4 *)(iVar6 + 0x1e8));
            if ((cVar3 == '\0') && ((*(int *)(iVar5 + 0x30) != 9 && (*(int *)(iVar5 + 0x30) != 10)))
               ) {
              iVar6 = FUN_00456b70(*(undefined4 *)(iVar6 + 0x1e8),*(undefined4 *)(param_1 + 0x28));
              if (-1 < iVar6) {
                iVar7 = FUN_00456c30();
                if (iVar7 == 0) break;
                *(undefined4 *)(iVar7 + 0x58) = *(undefined4 *)(iVar5 + 0x24);
                pvVar8 = operator_new(0xcc);
                local_8 = 0;
                if (pvVar8 == (void *)0x0) {
                  iVar5 = 0;
                }
                else {
                  iVar5 = FUN_0042a580(param_1,0);
                }
                local_8 = 0xffffffff;
                FUN_0042ac90(iVar6,6);
                *(undefined1 *)(iVar5 + 0xc4) = 1;
                FUN_00431630(iVar5);
                FUN_0042d270(iVar5);
              }
            }
          }
        }
        local_18 = local_18 + 1;
        iVar5 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x48))();
      } while (local_18 < iVar5);
    }
  }
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 00444030  role=CandidateAction-caller  FUN_00444030 ====

undefined4 FUN_00444030(int param_1,int *param_2,void *param_3,undefined1 *param_4)

{
  int iVar1;
  int iVar2;
  int *piVar3;
  int iVar4;
  uint uVar5;
  basic_ostream<char,std::char_traits<char>_> *pbVar6;
  basic_ostream<char,struct_std::char_traits<char>_> *pbVar7;
  int iVar8;
  int *unaff_FS_OFFSET;
  int iVar9;
  undefined4 uVar10;
  _func_basic_ostream<char,struct_std::char_traits<char>_>_ptr_basic_ostream<char,struct_std::char_traits<char>_>_ptr
  *p_Var11;
  undefined1 local_28 [8];
  undefined1 local_20 [8];
  int local_18;
  int local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  iVar9 = param_1;
  local_8 = 0xffffffff;
  puStack_c = &LAB_00503ce0;
  local_10 = *unaff_FS_OFFSET;
  uVar5 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_14 = 0;
  local_18 = FUN_00444720(param_3,&local_14,local_20);
  iVar4 = local_14;
  piVar3 = param_2;
  if (local_18 == -1) {
LAB_004444fa:
    *unaff_FS_OFFSET = local_10;
    return 0;
  }
  iVar8 = *(int *)(iVar9 + 0x20);
  iVar1 = *(int *)(iVar8 + 0x28);
  if (((iVar1 < 0) || (iVar2 = *(int *)(iVar8 + 0x30), *(int *)(iVar8 + 0x34) - iVar2 >> 2 <= iVar1)
      ) || (*(int *)(iVar2 + iVar1 * 4) == 0)) goto LAB_004444fa;
  if ((iVar1 < 0) || (*(int *)(iVar8 + 0x34) - iVar2 >> 2 <= iVar1)) {
    iVar8 = 0;
  }
  else {
    iVar8 = *(int *)(iVar2 + iVar1 * 4);
  }
  if (*(int *)(iVar8 + 0x18) < local_14) {
    local_18 = 0;
  }
  (**(code **)(*param_2 + 0x38))(local_28,param_3,1,uVar5);
  switch(local_18) {
  case 0:
    FUN_004aaf20(&param_1,0);
    FUN_0044b680();
    break;
  case 1:
    FUN_004489f0(local_20);
    FUN_0044b680();
    break;
  case 2:
    param_3 = operator_new(0xcc);
    local_8 = 0;
    if (param_3 == (void *)0x0) {
      param_3 = (void *)0x0;
    }
    else {
      param_3 = (void *)FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
    }
    local_8 = 0xffffffff;
    FUN_0042ace0(2,local_20);
    FUN_00456ce0();
    FUN_00459d60();
    FUN_00487fe0();
    *param_4 = 1;
    break;
  case 3:
    param_3 = operator_new(0xcc);
    local_8 = 1;
    if (param_3 == (void *)0x0) {
      param_3 = (void *)0x0;
    }
    else {
      param_3 = (void *)FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
    }
    local_8 = 0xffffffff;
    FUN_0042ace0(3,local_20);
    FUN_00456ce0();
    FUN_00459d60();
    FUN_00487fe0();
    *param_4 = 1;
    FUN_004aaf20(&param_1,0);
    break;
  case 4:
    param_3 = operator_new(0xcc);
    local_8 = 2;
    if (param_3 == (void *)0x0) {
      param_3 = (void *)0x0;
      uVar10 = 4;
    }
    else {
      param_3 = (void *)FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
      uVar10 = 4;
    }
    goto LAB_0044445b;
  case 5:
    (**(code **)(*piVar3 + 0x54))(local_20);
    param_2 = (int *)FUN_00456c30();
    if (param_2 == (int *)0x0) goto LAB_004444fa;
    param_3 = operator_new(0xcc);
    local_8 = 5;
    if (param_3 == (void *)0x0) {
      uVar10 = 5;
    }
    else {
      FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
      uVar10 = 5;
    }
    goto LAB_004442e4;
  case 6:
    (**(code **)(*piVar3 + 0x54))(local_20);
    param_2 = (int *)FUN_00456c30();
    if (param_2 == (int *)0x0) goto LAB_004444fa;
    param_3 = operator_new(0xcc);
    local_8 = 3;
    if (param_3 != (void *)0x0) {
      FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
    }
    uVar10 = 6;
    goto LAB_004442e4;
  default:
    iVar9 = *(int *)(iVar9 + 0x24);
    p_Var11 = endl_exref;
    pbVar6 = (basic_ostream<char,std::char_traits<char>_> *)
             FUN_004058f0(cout_exref,"entity ",iVar9,": something bad",endl_exref);
    pbVar7 = std::basic_ostream<char,std::char_traits<char>_>::operator<<(pbVar6,iVar9);
    pbVar6 = (basic_ostream<char,std::char_traits<char>_> *)FUN_004058f0(pbVar7);
    std::basic_ostream<char,std::char_traits<char>_>::operator<<(pbVar6,p_Var11);
    goto LAB_004444fa;
  case 8:
    param_3 = operator_new(0xcc);
    local_8 = 4;
    if (param_3 == (void *)0x0) {
      param_3 = (void *)0x0;
      uVar10 = 8;
    }
    else {
      param_3 = (void *)FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
      uVar10 = 8;
    }
    goto LAB_0044445b;
  case 9:
    (**(code **)(*piVar3 + 0x54))(local_20);
    param_2 = (int *)FUN_00456c30();
    if (param_2 == (int *)0x0) goto LAB_004444fa;
    param_3 = operator_new(0xcc);
    local_8 = 6;
    if (param_3 == (void *)0x0) {
      uVar10 = 9;
    }
    else {
      FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
      uVar10 = 9;
    }
LAB_004442e4:
    local_8 = 0xffffffff;
    FUN_0042ac90(*(undefined4 *)(iVar9 + 0x24),uVar10);
    FUN_00456ce0();
    *param_4 = 1;
    FUN_00459d60();
    goto LAB_00444493;
  case 10:
    param_3 = operator_new(0xcc);
    local_8 = 7;
    if (param_3 == (void *)0x0) {
      param_3 = (void *)0x0;
    }
    else {
      param_3 = (void *)FUN_0042a580(*(undefined4 *)(iVar9 + 0x20),iVar4);
    }
    uVar10 = 10;
LAB_0044445b:
    local_8 = 0xffffffff;
    FUN_0042ace0(uVar10,local_20);
    FUN_00456ce0();
    *param_4 = 1;
    FUN_00459d60();
LAB_00444493:
    FUN_00487fe0();
  }
  if (DAT_0059edbc != 0) {
    FUN_00481cb0();
  }
  *unaff_FS_OFFSET = local_10;
  return 1;
}



// ==== 004314e0  role=ActionResultInfo-caller  FUN_004314e0 ====

int __fastcall FUN_004314e0(int param_1)

{
  uint uVar1;
  uint uVar2;
  int iVar3;
  void *pvVar4;
  uint uVar5;
  int unaff_EBX;
  int *piVar6;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004ff37c;
  local_10 = *unaff_FS_OFFSET;
  uVar1 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  if (-1 < unaff_EBX) {
    uVar5 = 0;
    uVar2 = *(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2;
    if (uVar2 != 0) {
      piVar6 = *(int **)(param_1 + 0x50);
      do {
        iVar3 = *piVar6;
        if ((iVar3 != 0) && (*(int *)(iVar3 + 4) == unaff_EBX)) goto LAB_00431535;
        uVar5 = uVar5 + 1;
        piVar6 = piVar6 + 1;
      } while (uVar5 < uVar2);
    }
  }
  iVar3 = 0;
LAB_00431535:
  if (iVar3 == 0) {
    pvVar4 = operator_new(0xd8);
    local_8 = 0;
    if (pvVar4 == (void *)0x0) {
      iVar3 = 0;
    }
    else {
      iVar3 = FUN_00429eb0(pvVar4,unaff_EBX);
    }
    local_8 = 0xffffffff;
    FUN_00436550(uVar1);
  }
  *unaff_FS_OFFSET = local_10;
  return iVar3;
}



// ==== 00478a10  role=ActionResultInfo-caller  FUN_00478a10 ====

uint __thiscall FUN_00478a10(int *param_1,undefined4 param_2,undefined4 param_3,int param_4)

{
  bool bVar1;
  char cVar2;
  uint uVar3;
  undefined4 *puVar4;
  void *pvVar5;
  undefined4 uVar6;
  int iVar7;
  int *unaff_FS_OFFSET;
  int *piStack_2c;
  int local_24;
  int local_14;
  undefined4 *puStack_10;
  undefined4 uStack_c;
  
  uStack_c = 0xffffffff;
  puStack_10 = (undefined4 *)&LAB_00501f4c;
  local_14 = *unaff_FS_OFFSET;
  uVar3 = DAT_00590580 ^ (uint)&stack0xffffffc8;
  *unaff_FS_OFFSET = (int)&local_14;
  if ((param_1[4] != 0) && (local_24 = *(int *)(param_1[4] + 0x60), local_24 != 0)) {
    iVar7 = 0;
    piStack_2c = (int *)(uint)(uint3)piStack_2c;
    uVar3 = (**(code **)(*param_1 + 0x48))(uVar3);
    if (0 < (int)uVar3) {
      do {
        iVar7 = (**(code **)(*param_1 + 0x4c))(iVar7);
        if ((iVar7 != 0) && ((param_4 < 0 || (*(int *)(iVar7 + 0x2c) == param_4)))) {
          bVar1 = false;
          puVar4 = (undefined4 *)FUN_004314a0();
          if (puVar4 == (undefined4 *)0x0) {
            pvVar5 = operator_new(0xd8);
            if (pvVar5 == (void *)0x0) {
              puVar4 = (undefined4 *)0x0;
            }
            else {
              puStack_10 = puVar4;
              puVar4 = (undefined4 *)FUN_00429eb0(pvVar5,*(undefined4 *)(iVar7 + 0x24));
            }
            puStack_10 = (undefined4 *)0xffffffff;
            bVar1 = true;
          }
          cVar2 = FUN_0044c7b0(iVar7,param_2,param_3,0);
          param_1 = piStack_2c;
          if (cVar2 == '\0') {
            if ((bVar1) && (puVar4 != (undefined4 *)0x0)) {
              (**(code **)*puVar4)(1);
            }
          }
          else if ((bVar1) && (iVar7 = FUN_004314a0(), iVar7 != 0)) {
            if (puVar4 != (undefined4 *)0x0) {
              (**(code **)*puVar4)(1);
            }
            uVar6 = FUN_004314a0();
            FUN_0042a2e0(uVar6);
          }
          else {
            FUN_0042a2e0(puVar4);
            FUN_00431390(puVar4);
          }
        }
        iVar7 = local_24 + 1;
        uVar3 = (**(code **)(*param_1 + 0x48))();
        local_24 = iVar7;
      } while (iVar7 < (int)uVar3);
    }
    *unaff_FS_OFFSET = local_14;
    return uVar3 & 0xffffff00;
  }
  *unaff_FS_OFFSET = local_14;
  return 0;
}



// ==== 00478bb0  role=ActionResultInfo-caller  FUN_00478bb0 ====

uint __thiscall FUN_00478bb0(int *param_1,undefined4 param_2)

{
  bool bVar1;
  char cVar2;
  uint uVar3;
  undefined4 *puVar4;
  void *pvVar5;
  undefined4 uVar6;
  int iVar7;
  int *unaff_FS_OFFSET;
  int *piStack_2c;
  int local_24;
  int local_14;
  undefined4 *puStack_10;
  undefined4 uStack_c;
  
  uStack_c = 0xffffffff;
  puStack_10 = (undefined4 *)&LAB_00501f4c;
  local_14 = *unaff_FS_OFFSET;
  uVar3 = DAT_00590580 ^ (uint)&stack0xffffffc8;
  *unaff_FS_OFFSET = (int)&local_14;
  if ((param_1[4] != 0) && (local_24 = *(int *)(param_1[4] + 0x60), local_24 != 0)) {
    iVar7 = 0;
    piStack_2c = (int *)(uint)(uint3)piStack_2c;
    uVar3 = (**(code **)(*param_1 + 0x48))(uVar3);
    if (0 < (int)uVar3) {
      do {
        iVar7 = (**(code **)(*param_1 + 0x4c))(iVar7);
        if (iVar7 != 0) {
          bVar1 = false;
          puVar4 = (undefined4 *)FUN_004314a0();
          if (puVar4 == (undefined4 *)0x0) {
            pvVar5 = operator_new(0xd8);
            if (pvVar5 == (void *)0x0) {
              puVar4 = (undefined4 *)0x0;
            }
            else {
              puStack_10 = puVar4;
              puVar4 = (undefined4 *)FUN_00429eb0(pvVar5,*(undefined4 *)(iVar7 + 0x24));
            }
            puStack_10 = (undefined4 *)0xffffffff;
            bVar1 = true;
          }
          cVar2 = FUN_0044c7b0(iVar7,0xffffffff,param_2,1);
          param_1 = piStack_2c;
          if (cVar2 == '\0') {
            if ((bVar1) && (puVar4 != (undefined4 *)0x0)) {
              (**(code **)*puVar4)(1);
            }
          }
          else if ((bVar1) && (iVar7 = FUN_004314a0(), iVar7 != 0)) {
            if (puVar4 != (undefined4 *)0x0) {
              (**(code **)*puVar4)(1);
            }
            uVar6 = FUN_004314a0();
            FUN_0042a2e0(uVar6);
          }
          else {
            FUN_0042a2e0(puVar4);
            FUN_00431390(puVar4);
          }
        }
        iVar7 = local_24 + 1;
        uVar3 = (**(code **)(*param_1 + 0x48))();
        local_24 = iVar7;
      } while (iVar7 < (int)uVar3);
    }
    *unaff_FS_OFFSET = local_14;
    return uVar3 & 0xffffff00;
  }
  *unaff_FS_OFFSET = local_14;
  return 0;
}



// ==== 00478d40  role=ActionResultInfo-caller  FUN_00478d40 ====

uint __thiscall FUN_00478d40(int *param_1,undefined4 param_2)

{
  bool bVar1;
  char cVar2;
  uint uVar3;
  uint uVar4;
  undefined4 *puVar5;
  void *pvVar6;
  undefined4 uVar7;
  int iVar8;
  int *unaff_FS_OFFSET;
  int *piStack_30;
  int local_24;
  int local_14;
  undefined4 *puStack_10;
  undefined4 uStack_c;
  
  uStack_c = 0xffffffff;
  puStack_10 = (undefined4 *)&LAB_00501f1c;
  local_14 = *unaff_FS_OFFSET;
  uVar3 = DAT_00590580 ^ (uint)&stack0xffffffc0;
  *unaff_FS_OFFSET = (int)&local_14;
  uVar4 = param_1[4];
  if (uVar4 != 0) {
    local_24 = *(int *)(uVar4 + 0x60);
    if (local_24 != 0) {
LAB_00478db6:
      iVar8 = 0;
      piStack_30 = (int *)(uint)(uint3)piStack_30;
      uVar4 = (**(code **)(*param_1 + 0x48))(uVar3);
      if (0 < (int)uVar4) {
        do {
          iVar8 = (**(code **)(*param_1 + 0x4c))(iVar8);
          if (iVar8 != 0) {
            bVar1 = false;
            puVar5 = (undefined4 *)FUN_004314a0();
            if (puVar5 == (undefined4 *)0x0) {
              pvVar6 = operator_new(0xd8);
              if (pvVar6 == (void *)0x0) {
                puVar5 = (undefined4 *)0x0;
              }
              else {
                puStack_10 = puVar5;
                puVar5 = (undefined4 *)FUN_00429eb0(pvVar6,*(undefined4 *)(iVar8 + 0x24));
              }
              puStack_10 = (undefined4 *)0xffffffff;
              bVar1 = true;
            }
            cVar2 = FUN_0044c870(param_2);
            param_1 = piStack_30;
            if (cVar2 == '\0') {
              if ((bVar1) && (puVar5 != (undefined4 *)0x0)) {
                (**(code **)*puVar5)(1);
              }
            }
            else if ((bVar1) && (iVar8 = FUN_004314a0(), iVar8 != 0)) {
              if (puVar5 != (undefined4 *)0x0) {
                (**(code **)*puVar5)(1);
              }
              uVar7 = FUN_004314a0();
              FUN_0042a2e0(uVar7);
            }
            else {
              FUN_0042a2e0(puVar5);
              FUN_00431390(puVar5);
            }
          }
          iVar8 = local_24 + 1;
          uVar4 = (**(code **)(*param_1 + 0x48))();
          local_24 = iVar8;
        } while (iVar8 < (int)uVar4);
      }
      *unaff_FS_OFFSET = local_14;
      return uVar4 & 0xffffff00;
    }
    if (*(int *)(uVar4 + 0x54) - *(int *)(uVar4 + 0x50) >> 2 != 0) {
      local_24 = *(int *)(*(int *)(uVar4 + 0x54) + -4);
      uVar4 = 0;
      if (local_24 != 0) goto LAB_00478db6;
    }
  }
  *unaff_FS_OFFSET = local_14;
  return uVar4 & 0xffffff00;
}



