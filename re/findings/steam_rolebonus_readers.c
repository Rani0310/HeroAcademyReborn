// ==== 00447cd0  FUN_00447cd0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall FUN_00447cd0(int param_1,float param_2,int param_3)

{
  float fVar1;
  bool bVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  int iVar6;
  undefined4 uVar7;
  int iVar8;
  int iVar9;
  int *piVar10;
  void *pvVar11;
  int *unaff_FS_OFFSET;
  float10 fVar12;
  void *local_a4;
  int local_a0;
  undefined4 local_9c;
  void *local_94;
  int local_90;
  undefined4 local_8c;
  int local_84;
  int local_80;
  int local_7c;
  uint local_78;
  int local_74;
  int local_70;
  int local_6c;
  int local_68;
  undefined4 local_64;
  undefined4 local_60;
  int local_5c;
  uint local_58;
  undefined4 local_54;
  float local_50;
  int local_4c;
  int local_48;
  float local_44;
  undefined4 local_40;
  float local_3c;
  char local_35;
  void *local_34 [4];
  undefined4 local_24;
  uint local_20;
  uint local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_00501e5f;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_58 = 0;
  iVar6 = *(int *)(param_1 + 0x20);
  local_68 = param_3;
  local_7c = param_1;
  local_3c = param_2;
  local_18 = uVar4;
  if ((iVar6 != 0) && (iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)), iVar5 != 0)) {
    iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    local_74 = *(int *)(iVar5 + 0x204);
    if (local_74 != 0) {
      if (-1 < *(int *)(param_1 + 0x6c)) {
        iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        local_50 = *(float *)(iVar5 + 0x1e4);
        if ((local_50 == 0.0) && (*(char *)(local_68 + 0xc4) != '\0')) goto LAB_00447f7c;
      }
      if (((int)param_2 < 0) ||
         (*(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2 <= (int)param_2)) {
        local_5c = 0;
      }
      else {
        local_5c = *(int *)(*(int *)(iVar6 + 0x40) + (int)param_2 * 4);
      }
      iVar6 = FUN_004314e0(uVar4);
      fVar12 = (float10)FUN_0044dfb0();
      *(float *)(iVar6 + 0x10) = (float)fVar12;
      uVar7 = FUN_0044d140(param_1);
      *(undefined4 *)(iVar6 + 0x30) = uVar7;
      local_a4 = (void *)0x0;
      local_a0 = 0;
      local_9c = 0;
      local_8 = 0;
      iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
      local_35 = '\0';
      local_94 = (void *)0x0;
      local_90 = 0;
      local_8c = 0;
      local_8 = CONCAT31(local_8._1_3_,1);
      if (*(int *)(iVar5 + 0x150) < 1) {
        if ((*(int *)(local_74 + 0x2c) < 1) || (*(int *)(local_74 + 0x30) < 1)) {
          FUN_004363f0();
          param_1 = local_7c;
        }
        else {
          FUN_004365b0();
          FUN_0044eb30(&local_94,local_5c,*(undefined4 *)(param_1 + 0x24),
                       *(undefined4 *)(local_74 + 0x30));
          iVar5 = local_90 - (int)local_94 >> 0x1f;
          uVar4 = 0;
          if ((local_90 - (int)local_94) / 0x14 + iVar5 != iVar5) {
            local_4c = 0;
            pvVar11 = local_94;
            do {
              if (*(int *)((int)pvVar11 + local_4c) != 0) {
                local_50 = *(float *)(*(int *)((int)pvVar11 + local_4c) + 0x24);
                FUN_004363f0();
                pvVar11 = local_94;
                param_1 = local_7c;
              }
              local_4c = local_4c + 0x14;
              uVar4 = uVar4 + 1;
            } while (uVar4 < (uint)((local_90 - (int)pvVar11) / 0x14));
          }
          local_35 = '\x01';
        }
      }
      else {
        local_40 = *(undefined4 *)(local_5c + 0x48);
        local_3c = *(float *)(local_5c + 0x4c);
        local_64 = 0;
        local_60 = 0;
        local_54 = 0;
        local_50 = 0.0;
        (**(code **)(**(int **)(param_1 + 0x44) + 0x68))
                  (&local_a4,&local_40,*(int *)(iVar5 + 0x150),1,&local_54,&local_64);
      }
      uVar7 = *(undefined4 *)(param_1 + 0x28);
      local_6c = -1;
      iVar5 = FUN_0043a940(uVar7);
      local_50 = *(float *)(iVar5 + 0x164);
      if (0.0 < local_50) {
        iVar5 = FUN_0043a940(uVar7);
        local_3c = *(float *)(iVar5 + 0x164);
        local_50 = (float)(*(int *)(param_1 + 0x38) + -100);
        local_6c = FUN_004f30a0();
        if (local_6c < 1) {
          FUN_004790d0();
          FUN_004790d0();
          goto LAB_00447f7c;
        }
      }
      local_4c = 0;
      local_50 = (float)((uint)local_50 & 0xffffff00);
      local_84 = 0;
      local_78 = 0;
      if (local_a0 - (int)local_a4 >> 2 != 0) {
        local_80 = 0;
        do {
          iVar5 = local_78 * 4;
          cVar3 = FUN_004450d0(*(undefined4 *)(iVar5 + (int)local_a4),0,0);
          if (cVar3 != '\0') {
            iVar5 = *(int *)(iVar5 + (int)local_a4);
            iVar8 = *(int *)(param_1 + 0x20);
            if (((-1 < iVar5) && (iVar5 < *(int *)(iVar8 + 0x44) - *(int *)(iVar8 + 0x40) >> 2)) &&
               (local_48 = *(int *)(*(int *)(iVar8 + 0x40) + iVar5 * 4), local_48 != 0)) {
              local_70 = FUN_004314e0();
              iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
              iVar5 = *(int *)(iVar5 + 300);
              if ((-1 < iVar5) &&
                 (local_44 = (float)FUN_00456b70(iVar5,*(undefined4 *)(param_1 + 0x2c)),
                 -1 < (int)local_44)) {
                iVar8 = FUN_00456c30();
                if (iVar8 != 0) {
                  *(undefined4 *)(iVar8 + 0x58) = *(undefined4 *)(param_1 + 0x24);
                }
                iVar8 = FUN_0043a940(iVar5);
                if (*(char *)(*(int *)(iVar8 + 0x1fc) + 0x20) != '\0') {
                  local_3c = *(float *)(param_1 + 0x24);
                  (**(code **)(**(int **)(*(int *)(param_1 + 0x20) + 0x9c) + 0xdc))
                            (iVar5,local_3c,0xffffffff);
                }
                FUN_0044bef0(local_44,local_68);
                cVar3 = FUN_0044eae0();
                if ((cVar3 != '\0') && (cVar3 = FUN_004019f0(iVar8 + 0xc,"shield"), cVar3 != '\0'))
                {
                  FUN_00402b70(0);
                }
                FUN_00402aa0("tf2-gun");
                local_8._0_1_ = 2;
                iVar5 = *(int *)(iVar8 + 4);
                iVar8 = FUN_0043a9b0(local_34);
                local_8 = CONCAT31(local_8._1_3_,1);
                FUN_00402850();
                if (iVar5 == iVar8) {
                  FUN_00402ea0();
                  iVar5 = FUN_00402e30();
                  if (2 < iVar5) {
                    FUN_00402b70(0);
                  }
                }
              }
              iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
              iVar5 = local_48;
              if (((*(byte *)(iVar8 + 0x198) & 8) != 0) &&
                 (cVar3 = FUN_0044c980(1 - *(int *)(param_1 + 0x2c)), cVar3 != '\0')) {
                if (4 < *(uint *)(local_70 + 0x7c)) {
                  **(uint **)(local_70 + 0x6c) = **(uint **)(local_70 + 0x6c) | 8;
                }
                FUN_00402ea0();
                iVar8 = FUN_00402e50(0x42);
                if (iVar8 != 0) {
                  FUN_00402b70(0);
                }
              }
              local_44 = 1.0;
              if ((local_35 != '\0') && (0.0 < *(float *)(local_74 + 0x34))) {
                fVar1 = *(float *)(local_74 + 0x34);
                uVar4 = 0;
                local_3c = fVar1;
                if (7 < (int)local_78) {
                  iVar8 = (local_78 - 8 >> 3) + 1;
                  uVar4 = iVar8 * 8;
                  do {
                    iVar8 = iVar8 + -1;
                    local_3c = fVar1 * local_44 * fVar1 * fVar1 * fVar1 * fVar1 * fVar1 * fVar1;
                    local_44 = local_3c * fVar1;
                  } while (iVar8 != 0);
                }
                if (uVar4 < local_78) {
                  iVar8 = local_78 - uVar4;
                  do {
                    iVar8 = iVar8 + -1;
                    local_44 = fVar1 * local_44;
                  } while (iVar8 != 0);
                }
              }
              iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
              local_60 = *(undefined4 *)(iVar8 + 0x154);
              local_3c = (float)FUN_0044d140(param_1);
              iVar8 = FUN_004f30a0();
              if ((-1 < local_6c) && (local_6c < iVar8)) {
                iVar8 = local_6c;
              }
              if ((*(int *)(iVar5 + 0x30) == 10) || (*(int *)(iVar5 + 0x30) == 9)) {
                iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
                local_60 = *(undefined4 *)(iVar5 + 0x174);
                local_44 = (float)FUN_00448600(iVar8,local_60);
                local_20 = 0xf;
                local_24 = 0;
                local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
                FUN_004029a0("cleric",6);
                local_8._0_1_ = 3;
                iVar5 = *(int *)(param_1 + 0x28);
                iVar8 = FUN_0043a9b0(local_34);
                local_8 = CONCAT31(local_8._1_3_,1);
                if (0xf < local_20) {
                  operator_delete(local_34[0]);
                }
                if (iVar5 == iVar8) {
                  FUN_00402ea0();
                }
              }
              else {
                local_44 = (float)FUN_004490e0(iVar8);
                fVar12 = (float10)FUN_0044dfb0();
                if ((float10)1 == fVar12) {
                  FUN_00402aa0("cleric");
                  local_8 = CONCAT31(local_8._1_3_,4);
                  local_58 = local_58 | 1;
                  iVar5 = *(int *)(param_1 + 0x28);
                  iVar8 = FUN_0043a9b0(local_34);
                  if (iVar5 != iVar8) goto LAB_00448355;
                  bVar2 = true;
                }
                else {
LAB_00448355:
                  bVar2 = false;
                }
                local_8 = 1;
                if ((local_58 & 1) != 0) {
                  local_58 = local_58 & 0xfffffffe;
                  FUN_00402850();
                }
                if (bVar2) {
                  iVar5 = DAT_0059ee20 - DAT_0059ee1c >> 0x1f;
                  iVar8 = (DAT_0059ee20 - DAT_0059ee1c) / 0x24 + iVar5;
                  uVar4 = 0;
                  if (iVar8 != iVar5) {
                    piVar10 = (int *)(DAT_0059ee1c + 4);
                    do {
                      if (((*(int *)(local_48 + 0x24) < 0) ||
                          (*(int *)(local_48 + 0x24) == piVar10[1])) && (*piVar10 == 0x14)) {
                        if ((-1 < (int)uVar4) && (*(int *)(DAT_0059ee1c + 0x10 + uVar4 * 0x24) == 1)
                           ) {
                          FUN_00402b70(0);
                        }
                        break;
                      }
                      uVar4 = uVar4 + 1;
                      piVar10 = piVar10 + 9;
                    } while (uVar4 < (uint)(iVar8 - iVar5));
                  }
                }
              }
              local_4c = local_4c + (int)local_44;
              local_6c = local_6c - (int)local_44;
              local_50 = (float)CONCAT31(local_50._1_3_,local_44 != 0.0);
              if (local_6c == 0) break;
              if ((local_35 != '\0') && (0 < (int)local_44)) {
                local_84 = local_84 + 1;
              }
              if (*(int *)(local_48 + 0x30) == 9) {
                local_3c = *(float *)(DAT_005a08e0 + 0x18);
              }
              else {
                local_3c = *(float *)(DAT_005a08e0 + 0x14);
              }
              if (((*(int *)(param_1 + 0x20) != 0) && (cVar3 = FUN_0045a780(), cVar3 != '\0')) &&
                 (*(int *)(local_48 + 0x2c) == *(int *)(*(int *)(param_1 + 0x20) + 0x28))) {
                iVar8 = FUN_00459d60();
                iVar9 = FUN_0045bc70(*(undefined4 *)(iVar8 + 0xc));
                iVar5 = DAT_0059edbc;
                *(int *)(iVar8 + 0x14) = *(int *)(iVar8 + 0x14) + iVar9 * (int)local_3c;
                if (iVar5 != 0) {
                  FUN_00480f00(*(undefined4 *)(iVar5 + 300),_DAT_0052c158);
                  param_1 = local_7c;
                }
              }
              *(float *)(local_70 + 0x28) = local_44;
              *(char *)(local_70 + 0x68) = local_35;
              if (local_35 != '\0') {
                *(undefined4 *)(local_70 + 0xbc) = *(undefined4 *)(local_80 + 0xc + (int)local_94);
                *(undefined4 *)(local_70 + 0xc0) = *(undefined4 *)(local_80 + 0x10 + (int)local_94);
              }
            }
          }
          local_80 = local_80 + 0x14;
          local_78 = local_78 + 1;
        } while (local_78 < (uint)(local_a0 - (int)local_a4 >> 2));
      }
      uVar7 = *(undefined4 *)(param_1 + 0x28);
      iVar5 = FUN_0043a940(uVar7);
      if (0.0 < *(float *)(iVar5 + 0x164)) {
        iVar5 = FUN_0043a940(uVar7);
        local_60 = *(undefined4 *)(iVar5 + 0x164);
        iVar5 = FUN_004f30a0();
        iVar5 = FUN_004490e0(-iVar5);
        *(int *)(iVar6 + 0x28) = *(int *)(iVar6 + 0x28) + iVar5;
      }
      iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
      if (0.0 < *(float *)(iVar5 + 0x178)) {
        iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        local_60 = *(undefined4 *)(iVar5 + 0x178);
        uVar7 = FUN_004f30a0();
        iVar5 = FUN_004490e0(uVar7);
        *(int *)(iVar6 + 0x28) = *(int *)(iVar6 + 0x28) + iVar5;
        if (0 < iVar5) {
          iVar6 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
          iVar6 = FUN_00401ba0(0,*(undefined4 *)(iVar6 + 0x1c),"paladin",7);
          if (iVar6 == 0) {
            FUN_00402b70(0);
          }
        }
      }
      if (2 < local_84) {
        FUN_00402b70(0);
      }
      FUN_0044e890(local_50,0);
      if (local_94 != (void *)0x0) {
        operator_delete(local_94);
      }
      local_94 = (void *)0x0;
      local_90 = 0;
      local_8c = 0;
      if (local_a4 != (void *)0x0) {
        operator_delete(local_a4);
      }
    }
  }
LAB_00447f7c:
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_18 ^ (uint)&stack0xfffffffc);
  return;
}



// ==== 42bb40  FUN_0042bb40 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall FUN_0042bb40(int param_1)

{
  uint *puVar1;
  float fVar2;
  char cVar3;
  char cVar4;
  int *piVar5;
  undefined4 uVar6;
  int iVar7;
  int iVar8;
  int iVar9;
  code *pcVar10;
  basic_ostream<char,std::char_traits<char>_> *this;
  int *piVar11;
  int iVar12;
  int extraout_ECX;
  int *piVar13;
  int **ppiVar14;
  int iVar15;
  uint uVar16;
  uint uVar17;
  int **ppiVar18;
  int *unaff_FS_OFFSET;
  float10 fVar19;
  _func_basic_ostream<char,struct_std::char_traits<char>_>_ptr_basic_ostream<char,struct_std::char_traits<char>_>_ptr
  *p_Var20;
  undefined4 local_d4;
  undefined4 local_d0;
  int local_cc;
  undefined4 local_c8;
  int local_c4;
  undefined4 local_c0;
  int local_bc;
  undefined4 local_b8;
  int local_b4;
  undefined4 local_b0;
  void *local_ac;
  int local_a8;
  undefined4 local_a4;
  int local_9c;
  int local_98;
  int local_94;
  int local_90;
  int local_8c;
  int *local_88;
  int *local_84;
  int *local_80;
  undefined4 local_78;
  int *local_74;
  int local_70;
  int **local_6c;
  int **local_68;
  int **local_64;
  byte local_59;
  int local_58;
  float local_54;
  int local_50;
  undefined1 local_49;
  int local_48;
  float local_44;
  int local_40;
  float local_3c;
  int *local_38;
  int local_34;
  undefined1 local_30 [16];
  int local_20;
  uint local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_00502466;
  local_10 = *unaff_FS_OFFSET;
  local_14 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  iVar8 = *(int *)(param_1 + 0x1c);
  iVar7 = *(int *)(param_1 + 0x14);
  local_34 = param_1;
  if (((iVar8 < 0) || (*(int *)(iVar7 + 0x44) - *(int *)(iVar7 + 0x40) >> 2 <= iVar8)) ||
     (iVar8 = *(int *)(*(int *)(iVar7 + 0x40) + iVar8 * 4), local_50 = iVar8, iVar8 == 0))
  goto LAB_0042d221;
  local_38 = (int *)FUN_00457680(local_14);
  piVar5 = (int *)FUN_00457680();
  local_74 = piVar5;
  if ((local_38 == (int *)0x0) || (piVar5 == (int *)0x0)) goto LAB_0042d221;
  *(undefined4 *)(param_1 + 0x78) = 1;
  if ((*(char *)(param_1 + 0xc4) == '\0') && (*(int *)(*(int *)(param_1 + 0x14) + 0x60) == 0)) {
    *(int *)(*(int *)(param_1 + 0x14) + 0x60) = param_1;
  }
  iVar7 = *(int *)(DAT_0059edb8 + 0x28);
  if ((iVar7 < 0) || (*(int *)(DAT_0059edb8 + 0x34) - *(int *)(DAT_0059edb8 + 0x30) >> 2 <= iVar7))
  {
    local_70 = 0;
  }
  else {
    local_70 = *(int *)(*(int *)(DAT_0059edb8 + 0x30) + iVar7 * 4);
  }
  local_3c = (float)FUN_0045bc70(*(undefined4 *)(local_70 + 0xc));
  if ((((0 < (int)(*(int *)(DAT_0059edb8 + 0x34) - *(int *)(DAT_0059edb8 + 0x30) & 0xfffffffcU)) &&
       (piVar13 = *(int **)(DAT_0059edb8 + 0x30), *piVar13 != 0)) &&
      (4 < (int)(*(int *)(DAT_0059edb8 + 0x34) - (int)piVar13 & 0xfffffffcU))) && (piVar13[1] != 0))
  {
    fVar19 = (float10)FUN_00429e70();
    *(float *)(local_34 + 0x68) = (float)fVar19;
    fVar19 = (float10)FUN_00429e70();
    iVar7 = local_34;
    *(float *)(local_34 + 0x6c) = (float)fVar19;
    uVar6 = FUN_0045bdf0(1);
    *(undefined4 *)(iVar7 + 0x7c) = uVar6;
    uVar6 = FUN_0045bdf0(0);
    *(undefined4 *)(iVar7 + 0x80) = uVar6;
    piVar5 = local_74;
  }
  iVar15 = 0;
  local_6c = (int **)0x0;
  local_68 = (int **)0x0;
  local_64 = (int **)0x0;
  local_88 = (int *)0x0;
  local_84 = (int *)0x0;
  local_80 = (int *)0x0;
  local_8 = 1;
  iVar7 = (**(code **)(**(int **)(*(int *)(local_34 + 0x14) + 0x9c) + 0x48))();
  if (0 < iVar7) {
    do {
      iVar8 = *(int *)(*(int *)(local_34 + 0x14) + 0x9c);
      local_90 = -1;
      local_8c = -1;
      if ((-1 < iVar15) && (iVar15 < *(int *)(iVar8 + 0x18) - *(int *)(iVar8 + 0x14) >> 2)) {
        local_8c = iVar15 / *(int *)(iVar8 + 0x28);
        local_90 = iVar15 % *(int *)(iVar8 + 0x28);
      }
      FUN_00479050();
      iVar8 = FUN_0048b180();
      if ((iVar8 != 0) && (*(int *)(iVar8 + 0xc) == 7)) {
        local_44 = (float)(**(code **)(**(int **)(*(int *)(local_34 + 0x14) + 0x9c) + 0x4c))(iVar15)
        ;
        if ((local_44 == 0.0) ||
           ((*(int *)((int)local_44 + 0x30) == 10 || (*(int *)((int)local_44 + 0x30) == 9)))) {
          FUN_004968c0();
        }
        else {
          FUN_00436550();
        }
      }
      iVar15 = iVar15 + 1;
      iVar7 = (**(code **)(**(int **)(*(int *)(local_34 + 0x14) + 0x9c) + 0x48))();
      piVar5 = local_74;
      iVar8 = local_50;
    } while (iVar15 < iVar7);
  }
  if ((int)local_68 - (int)local_6c >> 2 != 0) {
    FUN_00436450();
    piVar5 = local_74;
  }
  iVar7 = local_34;
  switch(*(undefined4 *)(local_34 + 0x20)) {
  case 2:
    iVar9 = local_34 + 0x3c;
    iVar7 = (**(code **)(*piVar5 + 0x54))(iVar9);
    iVar15 = FUN_00456c30();
    if ((-1 < iVar7) && (iVar15 != 0)) {
      FUN_0044f810(1,*(undefined4 *)(local_34 + 0x1c));
    }
    local_44 = (float)FUN_004314e0();
    FUN_004489f0(iVar9);
    iVar7 = 0;
    if ((((DAT_0059edbc != 0) && (DAT_005a08e0 != 0)) && (DAT_0059edb8 != 0)) &&
       ((cVar4 = FUN_0045a780(), uVar6 = _DAT_0052c158, cVar4 != '\0' &&
        (*(int *)(iVar8 + 0x2c) == *(int *)(DAT_0059edb8 + 0x28))))) {
      iVar7 = *(int *)(DAT_005a08e0 + 4) * (int)local_3c;
      *(int *)(local_70 + 0x14) = *(int *)(local_70 + 0x14) + iVar7;
      FUN_00480f00(*(undefined4 *)(DAT_0059edbc + 300),uVar6);
      iVar8 = local_50;
    }
    if (*(int *)(iVar8 + 0x30) != 2) {
      cVar4 = FUN_004433d0();
      pcVar10 = *(code **)(*(int *)(iVar8 + 0x18) + 0x18);
      *(undefined4 *)(iVar8 + 0x30) = 2;
      cVar3 = (*pcVar10)();
      if (cVar3 != '\0') {
        cVar3 = FUN_004433d0();
        if (cVar3 == '\0') {
          if (cVar4 != '\0') {
            (**(code **)(**(int **)(iVar8 + 0x20) + 0x20))(iVar8);
          }
        }
        else if (cVar4 == '\0') {
          (**(code **)(**(int **)(iVar8 + 0x20) + 0x1c))(iVar8);
          *(int *)((int)local_44 + 0x2c) = iVar7;
          break;
        }
      }
    }
    *(int *)((int)local_44 + 0x2c) = iVar7;
    break;
  case 3:
    iVar9 = local_34 + 0x3c;
    iVar7 = (**(code **)(*piVar5 + 0x54))(iVar9);
    iVar15 = FUN_00456c30();
    if ((-1 < iVar7) && (iVar15 != 0)) {
      FUN_0044f810(1,*(undefined4 *)(local_34 + 0x1c));
    }
    FUN_00448870(iVar9,local_34);
    if (*(int *)(iVar8 + 0x30) == 2) break;
    cVar4 = FUN_004433d0();
    pcVar10 = *(code **)(*(int *)(iVar8 + 0x18) + 0x18);
    *(undefined4 *)(iVar8 + 0x30) = 2;
    cVar3 = (*pcVar10)();
    if (cVar3 == '\0') break;
    cVar3 = FUN_004433d0();
    if (cVar3 != '\0') {
      if (cVar4 == '\0') {
        (**(code **)(**(int **)(iVar8 + 0x20) + 0x1c))(iVar8);
      }
      break;
    }
    goto LAB_0042bfcb;
  case 4:
    (**(code **)(*piVar5 + 0x54))(local_34 + 0x3c);
    iVar15 = FUN_00456c30();
    if ((iVar15 == 0) || (cVar4 = FUN_00444aa0(0), cVar4 == '\0')) {
      *(undefined1 *)(iVar7 + 0x19) = 1;
    }
    else if ((*(char *)(iVar7 + 0xc4) != '\0') ||
            (cVar4 = FUN_004501d0(*(undefined4 *)(iVar15 + 0x24)), iVar8 = local_50, cVar4 == '\0'))
    {
      FUN_004460d0(iVar7);
    }
    if (*(int *)(iVar8 + 0x30) != 2) {
      cVar4 = FUN_004433d0();
      pcVar10 = *(code **)(*(int *)(iVar8 + 0x18) + 0x18);
      *(undefined4 *)(iVar8 + 0x30) = 2;
      cVar3 = (*pcVar10)();
      if (cVar3 != '\0') {
        cVar3 = FUN_004433d0();
        if (cVar3 == '\0') {
          if (cVar4 != '\0') {
            (**(code **)(**(int **)(iVar8 + 0x20) + 0x20))(iVar8);
          }
        }
        else if (cVar4 == '\0') {
          (**(code **)(**(int **)(iVar8 + 0x20) + 0x1c))(iVar8);
        }
      }
    }
    break;
  case 5:
    uVar6 = (**(code **)(*piVar5 + 0x54))(local_34 + 0x3c);
    local_38 = (int *)FUN_00456c30();
    if ((local_38 == (int *)0x0) || (cVar4 = FUN_004450d0(uVar6,1,0), cVar4 == '\0')) {
      *(undefined1 *)(iVar7 + 0x19) = 1;
    }
    else if ((*(char *)(iVar7 + 0xc4) != '\0') || (cVar4 = FUN_0044ff40(iVar7), cVar4 == '\0')) {
      FUN_00447cd0(iVar7);
    }
    goto LAB_0042c105;
  case 6:
    (**(code **)(*piVar5 + 0x54))(local_34 + 0x3c);
    iVar8 = FUN_00456c30();
    if (iVar8 != 0) {
      FUN_0044bef0(*(undefined4 *)(iVar7 + 0x1c),iVar7);
    }
    break;
  case 8:
    (**(code **)(*local_38 + 0x80))(*(undefined4 *)(iVar8 + 0x24));
    local_98 = FUN_00456c30();
    iVar7 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
    local_94 = *(int *)(iVar7 + 0x150);
    iVar15 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
    if ((*(char *)(*(int *)(iVar15 + 0x204) + 0x53) != '\0') &&
       (iVar15 = FUN_0043a940(*(undefined4 *)(local_98 + 0x28)),
       (*(byte *)(iVar15 + 0x199) & 4) == 0)) {
      local_94 = 0;
    }
    local_ac = (void *)0x0;
    local_a8 = 0;
    local_a4 = 0;
    local_8 = CONCAT31(local_8._1_3_,2);
    if (((*(byte *)(iVar7 + 0x19e) & 4) == 0) || (*(int *)(iVar8 + 0x2c) != 1)) {
      local_bc = *(int *)(iVar7 + 0x188);
      local_b8 = *(undefined4 *)(iVar7 + 400);
      local_b0 = *(undefined4 *)(iVar7 + 0x18c);
      local_b4 = *(int *)(iVar7 + 0x184);
      piVar13 = &local_bc;
      piVar11 = &local_b4;
    }
    else {
      local_c0 = *(undefined4 *)(iVar7 + 400);
      local_c4 = -*(int *)(iVar7 + 0x184);
      local_c8 = *(undefined4 *)(iVar7 + 0x18c);
      piVar13 = &local_c4;
      local_cc = -*(int *)(iVar7 + 0x188);
      piVar11 = &local_cc;
    }
    local_8c = local_34 + 0x3c;
    (**(code **)(*piVar5 + 0x68))(&local_ac,local_8c,local_94,0,piVar11,piVar13);
    local_38 = (int *)0x0;
    local_9c = 0;
    if ((_DAT_005a31ec & 1) == 0) {
      _DAT_005a31ec = _DAT_005a31ec | 1;
      DAT_005a31a8 = 0;
      _DAT_005a31ac = 0;
      _DAT_005a31b0 = 0;
      _atexit(FUN_0050b040);
    }
    FUN_004365b0();
    local_44 = 0.0;
    if (local_a8 - (int)local_ac >> 2 != 0) {
      do {
        iVar7 = *(int *)((int)local_ac + (int)local_44 * 4);
        iVar15 = *(int *)(local_34 + 0x14);
        if (((-1 < iVar7) && (iVar7 < *(int *)(iVar15 + 0x44) - *(int *)(iVar15 + 0x40) >> 2)) &&
           (iVar7 = *(int *)(*(int *)(iVar15 + 0x40) + iVar7 * 4), local_58 = iVar7, iVar7 != 0)) {
          uVar6 = *(undefined4 *)(iVar8 + 0x28);
          iVar15 = FUN_0043a940(uVar6);
          if (((*(byte *)(iVar15 + 0x198) & 4) == 0) ||
             (iVar15 = FUN_0043a940(uVar6), (*(byte *)(iVar15 + 0x19d) & 8) == 0)) {
            if ((*(int *)(iVar8 + 0x2c) != *(int *)(iVar7 + 0x2c)) ||
               ((iVar15 = FUN_0043a940(uVar6), *(char *)(*(int *)(iVar15 + 0x204) + 0x54) != '\0' ||
                (iVar15 = FUN_0043a940(*(undefined4 *)(iVar7 + 0x28)),
                (*(byte *)(iVar15 + 0x19d) & 0x80) != 0)))) {
              local_48 = FUN_004314e0();
              uVar6 = *(undefined4 *)(iVar7 + 0x4c);
              *(undefined4 *)(local_48 + 0x18) = *(undefined4 *)(iVar7 + 0x48);
              *(undefined4 *)(local_48 + 0x1c) = uVar6;
              local_54 = 0.0;
              if (*(int *)(iVar7 + 0x30) == 9) {
                uVar6 = *(undefined4 *)(iVar8 + 0x28);
                iVar8 = FUN_0043a940(uVar6);
                if ((((*(byte *)(iVar8 + 0x199) & 0x80) != 0) ||
                    ((iVar8 = FUN_0043a940(uVar6), (*(byte *)(iVar8 + 0x19a) & 1) != 0 &&
                     (iVar7 == local_98)))) && (cVar4 = FUN_00445a30(), cVar4 != '\0')) {
                  FUN_0044f810(0,*(undefined4 *)(local_34 + 0x1c));
                  *(undefined1 *)(local_48 + 0x34) = 1;
                }
              }
              else {
                local_78 = 0;
                iVar15 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
                if (*(char *)(*(int *)(iVar15 + 0x204) + 0x53) == '\0') {
                  cVar4 = FUN_0044eae0();
                  if (cVar4 != '\0') {
                    uVar6 = *(undefined4 *)(local_70 + 0xc);
                    goto LAB_0042c511;
                  }
                }
                else {
                  cVar4 = FUN_0044eae0();
                  if (cVar4 != '\0') {
                    uVar6 = *(undefined4 *)(local_70 + 0xc);
LAB_0042c511:
                    local_78 = FUN_0045bd10(uVar6);
                    iVar7 = local_58;
                  }
                }
                local_d4 = *(undefined4 *)(iVar7 + 0x48);
                local_d0 = *(undefined4 *)(iVar7 + 0x4c);
                fVar19 = (float10)FUN_0044e760(&local_d4,local_8c);
                local_54 = (float)fVar19;
                if ((0 < local_94) &&
                   (fVar19 = (float10)FUN_0044d9b0(iVar7), (float10)_DAT_0051f764 < fVar19)) {
                  fVar19 = (float10)FUN_0044d9b0(iVar7);
                  local_54 = (float)(fVar19 * (float10)local_54);
                }
                iVar15 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
                local_58 = *(undefined4 *)(iVar15 + 0x140);
                iVar15 = FUN_004f30a0();
                if (*(int *)(iVar7 + 0x2c) == *(int *)(iVar8 + 0x2c)) {
                  iVar9 = *(int *)(iVar7 + 0x38);
                  iVar12 = iVar9 + -100;
                  if (iVar15 <= iVar9 + -100) {
                    iVar12 = iVar15;
                  }
                  if (iVar12 < 0) {
                    iVar15 = 0;
                  }
                  else if (iVar9 + -100 < iVar15) {
                    iVar15 = iVar9 + -100;
                  }
                }
                iVar9 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
                local_58 = *(int *)(iVar9 + 0x160);
                uVar6 = FUN_004f30a0();
                local_54 = (float)FUN_00448a70(iVar15,local_58,uVar6);
                uVar6 = *(undefined4 *)(iVar7 + 0x28);
                local_38 = (int *)((int)local_38 + (int)local_54);
                iVar15 = FUN_0043a940(uVar6);
                if (((*(byte *)(iVar15 + 0x199) & 4) == 0) &&
                   (iVar15 = FUN_0043a940(uVar6), (*(byte *)(iVar15 + 0x19e) & 8) == 0)) {
                  local_9c = local_9c + (int)local_54;
                }
                if ((*(int *)(iVar7 + 0x30) == 9) &&
                   ((iVar15 = FUN_0043a940(uVar6), (*(byte *)(iVar15 + 0x199) & 0x10) != 0 ||
                    (iVar15 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28)),
                    (*(byte *)(iVar15 + 0x19a) & 1) != 0)))) {
                  FUN_0044f810(0,*(undefined4 *)(local_34 + 0x1c));
                  *(undefined1 *)(local_48 + 0x34) = 1;
                }
                iVar8 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
                FUN_004023e0(*(int *)(iVar8 + 0x204) + 0x84);
                local_8._0_1_ = 3;
                if ((((0 < (int)local_54) && (local_20 != 0)) && (iVar7 == local_98)) &&
                   ((iVar8 = FUN_0044cb60(iVar7,local_30), -1 < iVar8 &&
                    (*(int *)(iVar7 + 0x50) != 0)))) {
                  iVar9 = 0;
                  iVar15 = (**(code **)(**(int **)(iVar7 + 0x50) + 0x48))();
                  if (0 < iVar15) {
                    do {
                      iVar15 = (**(code **)(**(int **)(iVar7 + 0x50) + 0x4c))(iVar9);
                      if ((iVar15 != 0) && (*(int *)(iVar15 + 0x28) == iVar8)) {
                        cVar4 = FUN_0044c630(*(undefined4 *)(iVar15 + 0x24));
                        if (cVar4 != '\0') {
                          *(int *)(local_48 + 0x94) = iVar8;
                        }
                        break;
                      }
                      iVar9 = iVar9 + 1;
                      iVar15 = (**(code **)(**(int **)(iVar7 + 0x50) + 0x48))();
                    } while (iVar9 < iVar15);
                  }
                }
                local_8 = CONCAT31(local_8._1_3_,2);
                FUN_00402850();
              }
              iVar8 = local_48;
              local_78 = *(undefined4 *)(iVar7 + 0x24);
              FUN_004363f0();
              uVar6 = *(undefined4 *)(iVar7 + 0x4c);
              *(undefined4 *)(iVar8 + 0x20) = *(undefined4 *)(iVar7 + 0x48);
              *(int *)(iVar8 + 0x28) = -(int)local_54;
              goto LAB_0042c720;
            }
          }
          else if ((*(int *)(iVar8 + 0x2c) == *(int *)(iVar7 + 0x2c)) ||
                  (iVar15 = FUN_0043a940(uVar6), *(char *)(*(int *)(iVar15 + 0x204) + 0x54) != '\0')
                  ) {
            iVar8 = FUN_004314e0();
            uVar6 = FUN_0044f730(iVar7);
            *(undefined4 *)(iVar8 + 0x94) = uVar6;
            FUN_0044c930();
            iVar7 = FUN_0043a940(*(undefined4 *)(iVar7 + 0x28));
            FUN_00449180(*(undefined4 *)(iVar7 + 0x134));
            iVar7 = local_58;
            piVar5 = *(int **)(local_58 + 0x44);
            iVar15 = FUN_0044eab0();
            (**(code **)(*piVar5 + 0x98))
                      (*(undefined4 *)(iVar7 + 0x24),*(undefined4 *)(iVar15 + 0x1c));
            uVar6 = *(undefined4 *)(iVar7 + 0x4c);
            *(undefined4 *)(iVar8 + 0x20) = *(undefined4 *)(iVar7 + 0x48);
LAB_0042c720:
            *(undefined4 *)(iVar8 + 0x24) = uVar6;
            iVar8 = local_50;
          }
        }
        local_44 = (float)((int)local_44 + 1);
      } while ((uint)local_44 < (uint)(local_a8 - (int)local_ac >> 2));
    }
    iVar7 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
    if (0 < *(int *)(*(int *)(iVar7 + 0x204) + 0x14)) {
      FUN_00436030(local_34);
    }
    iVar7 = 0;
    if ((((0 < (int)local_38) && (DAT_0059edbc != 0)) && (DAT_005a08e0 != 0)) &&
       ((*(int *)(local_34 + 0x14) != 0 &&
        (cVar4 = FUN_0045a780(), uVar6 = _DAT_0052c158, cVar4 != '\0')))) {
      iVar7 = *(int *)(DAT_005a08e0 + 8) * (int)local_3c;
      *(int *)(local_70 + 0x14) = *(int *)(local_70 + 0x14) + iVar7;
      FUN_00480f00(*(undefined4 *)(DAT_0059edbc + 300),uVar6);
      FUN_00480f00(*(undefined4 *)(DAT_0059edbc + 0x128),_DAT_0052c158);
      iVar8 = local_50;
    }
    iVar15 = FUN_004314e0();
    *(int *)(iVar15 + 0x2c) = iVar7;
    uVar6 = *(undefined4 *)(iVar8 + 0x28);
    iVar7 = FUN_0043a940(uVar6);
    local_3c = *(float *)(iVar7 + 0x168);
    if ((0.0 < local_3c) && (0 < local_9c)) {
      iVar7 = FUN_0043a940(uVar6);
      local_3c = *(float *)(iVar7 + 0x168);
      local_44 = (float)FUN_004f30a0();
      if ((_DAT_005a31ec & 2) == 0) {
        _DAT_005a31ec = _DAT_005a31ec | 2;
        DAT_005a31dc = 0;
        DAT_005a31e0 = 0;
        _DAT_005a31e4 = 0;
        _atexit(FUN_0050b000);
      }
      FUN_004365b0();
      piVar5 = local_74;
      local_38 = (int *)0x0;
      iVar7 = (**(code **)(*local_74 + 0x48))();
      if (0 < iVar7) {
        do {
          iVar7 = (**(code **)(*piVar5 + 0x4c))(local_38);
          if (((iVar7 != 0) && (*(int *)(iVar7 + 0x2c) == *(int *)(iVar8 + 0x2c))) &&
             (iVar15 = FUN_0043a940(*(undefined4 *)(iVar7 + 0x28)),
             (*(byte *)(iVar15 + 0x199) & 4) == 0)) {
            local_3c = *(float *)(iVar7 + 0x24);
            FUN_004363f0();
            piVar5 = local_74;
            iVar8 = local_50;
          }
          piVar13 = (int *)((int)local_38 + 1);
          local_38 = piVar13;
          iVar7 = (**(code **)(*piVar5 + 0x48))();
        } while ((int)piVar13 < iVar7);
      }
      iVar15 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
      iVar7 = DAT_005a31e0 - DAT_005a31dc >> 2;
      local_59 = *(byte *)(iVar15 + 0x199) >> 3 & 1;
      local_8c = iVar7;
      if (0 < iVar7) {
        local_3c = (float)((int)local_44 / (iVar7 + 3)) / (float)_DAT_0052c258 +
                   (float)_DAT_0052c130;
        FUN_00436ff0(local_3c);
        local_38 = (int *)FUN_004f30a0();
        local_3c = 0.0;
        if (0 < iVar7) {
          do {
            iVar15 = *(int *)(DAT_005a31dc + (int)local_3c * 4);
            iVar9 = *(int *)(local_34 + 0x14);
            if (((-1 < iVar15) && (iVar15 < *(int *)(iVar9 + 0x44) - *(int *)(iVar9 + 0x40) >> 2))
               && (iVar15 = *(int *)(*(int *)(iVar9 + 0x40) + iVar15 * 4), iVar15 != 0)) {
              local_49 = local_59 != 0;
              if ((bool)local_49) {
                *(int *)(iVar15 + 0x60) = *(int *)(iVar15 + 0x60) + (int)local_38;
              }
              iVar7 = FUN_004314e0();
              if (*(int *)(iVar15 + 0x30) == 9) {
                iVar15 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
                local_44 = *(float *)(iVar15 + 0x174);
                uVar6 = FUN_00448600(local_38,local_44);
              }
              else {
                uVar6 = FUN_004490e0(local_38);
              }
              *(undefined4 *)(iVar7 + 0x28) = uVar6;
              *(undefined1 *)(iVar7 + 0x35) = local_49;
              iVar7 = local_8c;
            }
            local_3c = (float)((int)local_3c + 1);
          } while ((int)local_3c < iVar7);
        }
      }
    }
    if (*(int *)(iVar8 + 0x30) != 10) {
      cVar4 = FUN_004433d0();
      cVar3 = (**(code **)(*(int *)(iVar8 + 0x18) + 0x18))();
      if (cVar3 != '\0') {
        FUN_004afbc0();
      }
      pcVar10 = *(code **)(*(int *)(iVar8 + 0x18) + 0x18);
      *(undefined4 *)(iVar8 + 0x30) = 10;
      cVar3 = (*pcVar10)();
      if (cVar3 != '\0') {
        cVar3 = FUN_004433d0();
        if (cVar3 == '\0') {
          if (cVar4 != '\0') {
            pcVar10 = *(code **)(**(int **)(iVar8 + 0x20) + 0x20);
            goto LAB_0042ca89;
          }
        }
        else if (cVar4 == '\0') {
          pcVar10 = *(code **)(**(int **)(iVar8 + 0x20) + 0x1c);
LAB_0042ca89:
          (*pcVar10)(iVar8);
        }
      }
    }
    cVar4 = (**(code **)(*(int *)(iVar8 + 0x18) + 0x18))();
    if (cVar4 != '\0') {
      if (*(int *)(iVar8 + 0x1c) == 0) {
        uVar6 = 0;
      }
      else {
        uVar6 = *(undefined4 *)(*(int *)(iVar8 + 0x1c) + 0x28);
      }
      piVar5 = (int *)__RTDynamicCast(uVar6,0,&PTR_vftable_00592c94,&PTR_vftable_00592bf4,0);
      if (piVar5 != (int *)0x0) {
        (**(code **)(*piVar5 + 0xc))(0);
      }
    }
    local_8 = CONCAT31(local_8._1_3_,1);
    if (local_ac != (void *)0x0) {
      operator_delete(local_ac);
    }
    local_ac = (void *)0x0;
    local_a8 = 0;
    local_a4 = 0;
    break;
  case 9:
    (**(code **)(*piVar5 + 0x54))(local_34 + 0x3c);
    iVar7 = FUN_00456c30();
    if ((iVar7 == 0) || (cVar4 = FUN_00445570(), cVar4 == '\0')) {
      *(undefined1 *)(local_34 + 0x19) = 1;
    }
    else {
      FUN_004486a0(iVar8,local_34);
    }
LAB_0042c105:
    if (*(int *)(iVar8 + 0x30) != 2) {
      cVar4 = FUN_004433d0();
      pcVar10 = *(code **)(*(int *)(iVar8 + 0x18) + 0x18);
      *(undefined4 *)(iVar8 + 0x30) = 2;
      cVar3 = (*pcVar10)();
      if (cVar3 != '\0') {
        cVar3 = FUN_004433d0();
        if (cVar3 == '\0') {
LAB_0042bfcb:
          if (cVar4 != '\0') {
            (**(code **)(**(int **)(iVar8 + 0x20) + 0x20))(iVar8);
          }
        }
        else if (cVar4 == '\0') {
          (**(code **)(**(int **)(iVar8 + 0x20) + 0x1c))(iVar8);
        }
      }
    }
    break;
  case 10:
    if (DAT_005a09e7 == '\0') {
      uVar6 = *(undefined4 *)(*(int *)(local_34 + 0x14) + 0x98);
    }
    else {
      iVar8 = FUN_00459d60();
      uVar6 = *(undefined4 *)(iVar8 + 0x3c);
    }
    iVar8 = FUN_0044eab0();
    (**(code **)(**(int **)(iVar8 + 0x1c) + 0x98))(*(undefined4 *)(local_34 + 0x1c),uVar6);
    FUN_00454910();
  }
  iVar8 = local_34;
  if (*(char *)(local_34 + 0xc4) == '\0') {
    uVar17 = 0;
    if (*(int *)(local_34 + 0x54) - *(int *)(local_34 + 0x50) >> 2 != 0) {
      do {
        iVar7 = *(int *)(*(int *)(iVar8 + 0x50) + uVar17 * 4);
        if (iVar7 != 0) {
          iVar15 = *(int *)(iVar7 + 4);
          iVar8 = *(int *)(iVar8 + 0x14);
          if (((-1 < iVar15) && (iVar15 < *(int *)(iVar8 + 0x44) - *(int *)(iVar8 + 0x40) >> 2)) &&
             (iVar8 = *(int *)(*(int *)(iVar8 + 0x40) + iVar15 * 4), iVar8 != 0)) {
            uVar6 = *(undefined4 *)(iVar8 + 0x4c);
            *(undefined4 *)(iVar7 + 0x20) = *(undefined4 *)(iVar8 + 0x48);
            *(undefined4 *)(iVar7 + 0x24) = uVar6;
          }
          FUN_00435780(local_34,iVar7 + 0x18);
          iVar8 = local_34;
        }
        uVar17 = uVar17 + 1;
      } while (uVar17 < (uint)(*(int *)(iVar8 + 0x54) - *(int *)(iVar8 + 0x50) >> 2));
    }
    FUN_00456de0(*(undefined4 *)(iVar8 + 0x14),iVar8);
    FUN_0042d270(iVar8);
    if (0 < *(int *)(iVar8 + 200)) {
      FUN_004570c0(*(undefined4 *)(iVar8 + 0x14),iVar8);
      iVar8 = *(int *)(iVar8 + 0x14);
      iVar7 = *(int *)(iVar8 + 0x28);
      if ((iVar7 < 0) || (*(int *)(iVar8 + 0x34) - *(int *)(iVar8 + 0x30) >> 2 <= iVar7)) {
        iVar7 = 0;
      }
      else {
        iVar7 = *(int *)(*(int *)(iVar8 + 0x30) + iVar7 * 4);
      }
      if (*(int *)(iVar7 + 0x18) == 1) {
        (**(code **)(**(int **)(iVar8 + 0x9c) + 0xe4))(*(undefined4 *)(iVar8 + 0x28));
      }
    }
    iVar8 = local_34;
    uVar17 = 0;
    if (*(int *)(local_34 + 0xb8) - *(int *)(local_34 + 0xb4) >> 2 != 0) {
      do {
        if (*(int *)(*(int *)(iVar8 + 0xb4) + uVar17 * 4) != 0) {
          FUN_0042d270(*(undefined4 *)(*(int *)(iVar8 + 0xb4) + uVar17 * 4));
        }
        uVar17 = uVar17 + 1;
      } while (uVar17 < (uint)(*(int *)(iVar8 + 0xb8) - *(int *)(iVar8 + 0xb4) >> 2));
    }
  }
  if (0 < (int)(*(int *)(DAT_0059edb8 + 0x34) - *(int *)(DAT_0059edb8 + 0x30) & 0xfffffffcU)) {
    puVar1 = *(uint **)(DAT_0059edb8 + 0x30);
    if (((*puVar1 != 0) && (4 < (int)(*(int *)(DAT_0059edb8 + 0x34) - (int)puVar1 & 0xfffffffcU)))
       && (puVar1[1] != 0)) {
      local_38 = (int *)0x0;
      uVar17 = ((int)(*(int *)(DAT_0059edb8 + 0x34) - *(int *)(DAT_0059edb8 + 0x30) & 0xfffffffcU) <
               1) - 1 & *puVar1;
      iVar8 = *(int *)(uVar17 + 0x2c) - *(int *)(uVar17 + 0x28) >> 2;
      if (iVar8 != 0) {
        iVar7 = *(int *)(uVar17 + 8);
        piVar5 = *(int **)(uVar17 + 0x28);
        do {
          iVar15 = *piVar5;
          if (((-1 < iVar15) && (iVar15 < *(int *)(iVar7 + 0x44) - *(int *)(iVar7 + 0x40) >> 2)) &&
             (iVar15 = *(int *)(*(int *)(iVar7 + 0x40) + iVar15 * 4), iVar15 != 0)) {
            local_38 = (int *)((int)local_38 + *(int *)(iVar15 + 0x38));
          }
          piVar5 = piVar5 + 1;
          iVar8 = iVar8 + -1;
        } while (iVar8 != 0);
      }
      local_44 = (float)(int)local_38;
      local_3c = (float)FUN_00488330();
      iVar8 = DAT_0059edb8;
      *(float *)(local_34 + 0x70) = local_44 / (float)(int)local_3c;
      if ((int)(*(int *)(iVar8 + 0x34) - *(int *)(iVar8 + 0x30) & 0xfffffffcU) < 5) {
        iVar8 = 0;
      }
      else {
        iVar8 = *(int *)(*(int *)(iVar8 + 0x30) + 4);
      }
      local_38 = (int *)0x0;
      iVar7 = *(int *)(iVar8 + 0x2c) - *(int *)(iVar8 + 0x28) >> 2;
      if (iVar7 != 0) {
        iVar15 = *(int *)(iVar8 + 8);
        piVar5 = *(int **)(iVar8 + 0x28);
        do {
          iVar8 = *piVar5;
          if (((-1 < iVar8) && (iVar8 < *(int *)(iVar15 + 0x44) - *(int *)(iVar15 + 0x40) >> 2)) &&
             (iVar8 = *(int *)(*(int *)(iVar15 + 0x40) + iVar8 * 4), iVar8 != 0)) {
            local_38 = (int *)((int)local_38 + *(int *)(iVar8 + 0x38));
          }
          piVar5 = piVar5 + 1;
          iVar7 = iVar7 + -1;
        } while (iVar7 != 0);
      }
      local_44 = (float)(int)local_38;
      local_3c = (float)FUN_00488330();
      iVar8 = local_34;
      *(float *)(local_34 + 0x74) = local_44 / (float)(int)local_3c;
      uVar6 = FUN_0045bdf0(1);
      *(undefined4 *)(iVar8 + 0x84) = uVar6;
      uVar6 = FUN_0045bdf0(0);
      *(undefined4 *)(iVar8 + 0x88) = uVar6;
    }
  }
  ppiVar18 = local_6c;
  if (local_6c != local_68) {
    memmove(local_6c,local_68,0);
    local_68 = ppiVar18;
  }
  ppiVar14 = local_68;
  if (local_88 != local_84) {
    local_84 = local_88;
  }
  local_48 = 0;
  iVar7 = (**(code **)(**(int **)(*(int *)(iVar8 + 0x14) + 0x9c) + 0x48))();
  if (0 < iVar7) {
    do {
      piVar5 = *(int **)(*(int *)(local_34 + 0x14) + 0x9c);
      local_40 = -1;
      local_3c = -NAN;
      if ((-1 < local_48) && (local_48 < piVar5[6] - piVar5[5] >> 2)) {
        local_3c = (float)(local_48 / piVar5[10]);
        local_40 = local_48 % piVar5[10];
      }
      iVar8 = piVar5[4];
      if (*(int *)(iVar8 + 0xa8c) < 0) {
        uVar17 = (**(code **)(*piVar5 + 0xec))();
        iVar8 = extraout_ECX;
        if (((int)uVar17 < 0) ||
           (iVar8 = DAT_005a08e4, DAT_005a08e8 - DAT_005a08e4 >> 2 <= (int)uVar17)) {
          p_Var20 = endl_exref;
          this = (basic_ostream<char,std::char_traits<char>_> *)
                 FUN_004058f0(cout_exref,"WARNING: old game board proto index, adjusting",iVar8);
          std::basic_ostream<char,std::char_traits<char>_>::operator<<(this,p_Var20);
          uVar17 = uVar17 % (uint)(DAT_005a08e8 - DAT_005a08e4 >> 2);
        }
        iVar8 = *(int *)(DAT_005a08e4 + uVar17 * 4);
      }
      else {
        iVar7 = *(int *)(iVar8 + 0xa88);
        iVar8 = *(int *)(iVar8 + 0xa8c);
        if (((((iVar7 < 0) || (DAT_005a0948 - DAT_005a0944 >> 2 <= iVar7)) ||
             (*(int *)(DAT_005a0944 + iVar7 * 4) == 0)) ||
            ((iVar8 < 0 ||
             (iVar7 = *(int *)(DAT_005a0944 + iVar7 * 4),
             *(int *)(iVar7 + 0x30) - *(int *)(iVar7 + 0x2c) >> 2 <= iVar8)))) ||
           (iVar8 = *(int *)(*(int *)(iVar7 + 0x2c) + iVar8 * 4), iVar8 == 0)) {
          iVar8 = 0;
        }
        else {
          iVar8 = *(int *)(iVar8 + 0x40);
        }
      }
      fVar2 = local_3c;
      iVar8 = *(int *)(iVar8 + 0x20);
      uVar16 = 0;
      uVar17 = *(int *)(iVar8 + 8) - *(int *)(iVar8 + 4) >> 2;
      if (uVar17 != 0) {
        piVar5 = *(int **)(iVar8 + 4);
        do {
          if (((*piVar5 != 0) && (ppiVar14 = local_68, *(int *)(*piVar5 + 4) == local_40)) &&
             (*(float *)(*piVar5 + 8) == local_3c)) {
            iVar8 = (*(int **)(iVar8 + 4))[uVar16];
            if ((iVar8 != 0) && (*(int *)(iVar8 + 0xc) == 7)) {
              piVar5 = (int *)(**(code **)(**(int **)(*(int *)(local_34 + 0x14) + 0x9c) + 0x4c))
                                        (local_48);
              local_38 = piVar5;
              if ((piVar5 == (int *)0x0) || ((piVar5[0xc] == 10 || (piVar5[0xc] == 9)))) {
                if ((&local_40 < local_84) && (local_88 <= &local_40)) {
                  iVar8 = (int)&local_40 - (int)local_88 >> 3;
                  if (local_84 == local_80) {
                    uVar17 = (int)local_84 - (int)local_88 >> 3;
                    if (0x1ffffffe < uVar17) goto LAB_0042d23d;
                    uVar17 = uVar17 + 1;
                    uVar16 = (int)local_80 - (int)local_88 >> 3;
                    if (uVar16 < uVar17) {
                      if (0x1fffffff - (uVar16 >> 1) < uVar16) {
                        uVar16 = 0;
                      }
                      else {
                        uVar16 = uVar16 + (uVar16 >> 1);
                      }
                      if (uVar16 < uVar17) {
                        uVar16 = uVar17;
                      }
                      FUN_00485f30(uVar16);
                    }
                  }
                  if (local_84 != (int *)0x0) {
                    *local_84 = local_88[iVar8 * 2];
                    local_84[1] = local_88[iVar8 * 2 + 1];
                  }
                }
                else {
                  if (local_84 == local_80) {
                    uVar17 = (int)local_84 - (int)local_88 >> 3;
                    if (0x1ffffffe < uVar17) goto LAB_0042d23d;
                    uVar17 = uVar17 + 1;
                    uVar16 = (int)local_80 - (int)local_88 >> 3;
                    if (uVar16 < uVar17) {
                      if (0x1fffffff - (uVar16 >> 1) < uVar16) {
                        uVar16 = 0;
                      }
                      else {
                        uVar16 = uVar16 + (uVar16 >> 1);
                      }
                      if (uVar16 < uVar17) {
                        uVar16 = uVar17;
                      }
                      FUN_00485f30(uVar16);
                    }
                  }
                  if (local_84 != (int *)0x0) {
                    *local_84 = local_40;
                    local_84[1] = (int)fVar2;
                  }
                }
                local_84 = local_84 + 2;
                ppiVar14 = local_68;
              }
              else if ((&local_38 < local_68) && (local_6c <= &local_38)) {
                iVar8 = (int)&local_38 - (int)local_6c;
                if (local_68 == local_64) {
                  uVar17 = (int)local_68 - (int)local_6c >> 2;
                  if (0x3ffffffe < uVar17) {
LAB_0042d23d:
                    /* WARNING: Subroutine does not return */
                    std::_Xlength_error("vector<T> too long");
                  }
                  uVar17 = uVar17 + 1;
                  uVar16 = (int)local_64 - (int)local_6c >> 2;
                  if (uVar16 < uVar17) {
                    if (0x3fffffff - (uVar16 >> 1) < uVar16) {
                      uVar16 = 0;
                    }
                    else {
                      uVar16 = uVar16 + (uVar16 >> 1);
                    }
                    if (uVar16 < uVar17) {
                      uVar16 = uVar17;
                    }
                    FUN_00403590(uVar16);
                  }
                }
                if (local_68 != (int **)0x0) {
                  *local_68 = local_6c[iVar8 >> 2];
                }
                local_68 = local_68 + 1;
                ppiVar14 = local_68;
              }
              else {
                if (local_68 == local_64) {
                  uVar17 = (int)local_68 - (int)local_6c >> 2;
                  if (0x3ffffffe < uVar17) goto LAB_0042d23d;
                  uVar17 = uVar17 + 1;
                  uVar16 = (int)local_64 - (int)local_6c >> 2;
                  if (uVar16 < uVar17) {
                    if (0x3fffffff - (uVar16 >> 1) < uVar16) {
                      uVar16 = 0;
                    }
                    else {
                      uVar16 = uVar16 + (uVar16 >> 1);
                    }
                    if (uVar16 < uVar17) {
                      uVar16 = uVar17;
                    }
                    FUN_00403590(uVar16);
                  }
                }
                if (local_68 != (int **)0x0) {
                  *local_68 = piVar5;
                }
                local_68 = local_68 + 1;
                ppiVar14 = local_68;
              }
            }
            break;
          }
          uVar16 = uVar16 + 1;
          piVar5 = piVar5 + 1;
        } while (uVar16 < uVar17);
      }
      iVar15 = local_48 + 1;
      local_48 = iVar15;
      iVar7 = (**(code **)(**(int **)(*(int *)(local_34 + 0x14) + 0x9c) + 0x48))();
      iVar8 = local_34;
      ppiVar18 = local_6c;
    } while (iVar15 < iVar7);
  }
  if ((int)ppiVar14 - (int)ppiVar18 >> 2 != 0) {
    FUN_00436450();
    iVar8 = local_34;
    ppiVar18 = local_6c;
  }
  if ((*(char *)(iVar8 + 0xc4) == '\0') && (*(int *)(*(int *)(iVar8 + 0x14) + 0x60) == iVar8)) {
    *(undefined4 *)(*(int *)(iVar8 + 0x14) + 0x60) = 0;
  }
  *(undefined4 *)(iVar8 + 0x78) = 2;
  if (local_88 != (int *)0x0) {
    operator_delete(local_88);
  }
  if (ppiVar18 != (int **)0x0) {
    operator_delete(ppiVar18);
  }
LAB_0042d221:
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_14 ^ (uint)&stack0xfffffffc);
  return;
}



// ==== 0044e160  FUN_0044e160 ====

float10 FUN_0044e160(int param_1)

{
  float fVar1;
  int iVar2;
  int iVar3;
  int local_10;
  
  iVar2 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  fVar1 = *(float *)(iVar2 + 0x154);
  if (*(int *)(param_1 + 0x50) == 0) {
    return (float10)fVar1;
  }
  iVar3 = 0;
  iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
  if (iVar2 < 1) {
    return (float10)fVar1;
  }
  do {
    iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(iVar3);
    if (iVar2 != 0) {
      iVar2 = *(int *)(iVar2 + 0x28);
      FUN_0043ab00();
      if (local_10 == DAT_0059f370) {
        if ((iVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar2)) goto LAB_0044e226;
        iVar2 = *(int *)(DAT_0059f35c + iVar2 * 4);
      }
      else {
        iVar2 = *(int *)(DAT_0059f35c + *(int *)(local_10 + 0x10) * 4);
      }
      if (((iVar2 != 0) && (*(int *)(iVar2 + 8) - 1U < 2)) && (*(int *)(iVar2 + 0x1fc) != 0)) {
        FUN_0048ce00(0x3f800000);
      }
    }
LAB_0044e226:
    iVar3 = iVar3 + 1;
    iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (iVar2 <= iVar3) {
      return (float10)fVar1;
    }
  } while( true );
}



// ==== 4450d0  FUN_004450d0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 __thiscall FUN_004450d0(int param_1,int param_2,char param_3,char param_4)

{
  undefined4 uVar1;
  bool bVar2;
  char cVar3;
  char cVar4;
  bool bVar5;
  int iVar6;
  int iVar7;
  int iVar8;
  float10 fVar9;
  
  iVar6 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  if ((*(byte *)(iVar6 + 0x198) & 2) == 0) {
    return 0;
  }
  iVar6 = *(int *)(param_1 + 0x20);
  if (param_2 < 0) {
    return 0;
  }
  if (*(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2 <= param_2) {
    return 0;
  }
  iVar6 = *(int *)(*(int *)(iVar6 + 0x40) + param_2 * 4);
  if (iVar6 == 0) {
    return 0;
  }
  if (param_2 == *(int *)(param_1 + 0x24)) {
    return 0;
  }
  if (*(int *)(iVar6 + 0x2c) != *(int *)(param_1 + 0x2c)) {
    return 0;
  }
  iVar7 = FUN_0043a940(*(undefined4 *)(iVar6 + 0x28));
  cVar3 = FUN_004019f0(iVar7 + 0x28,"Structure");
  uVar1 = *(undefined4 *)(param_1 + 0x28);
  iVar7 = FUN_0043a940(uVar1);
  if (((*(byte *)(iVar7 + 0x19d) & 0x20) != 0) && (cVar3 == '\0')) {
    return 0;
  }
  iVar7 = FUN_0043a940(*(undefined4 *)(iVar6 + 0x28));
  if ((*(byte *)(iVar7 + 0x198) & 0x40) == 0) {
    cVar4 = FUN_0044eae0();
    if (cVar4 == '\0') {
LAB_00445191:
      bVar2 = false;
    }
    else {
      iVar7 = FUN_0043a940(uVar1);
      bVar2 = true;
      if ((*(byte *)(iVar7 + 0x19a) & 2) == 0) goto LAB_00445191;
    }
    iVar7 = FUN_0043a940(uVar1);
    if (((*(byte *)(iVar7 + 0x19d) & 0x20) == 0) || (cVar3 == '\0')) {
      bVar5 = false;
    }
    else {
      bVar5 = true;
    }
    if ((!bVar2) && (!bVar5)) {
      return 0;
    }
  }
  if (((*(int *)(iVar6 + 0x30) == 10) || (*(int *)(iVar6 + 0x30) == 9)) &&
     (iVar7 = FUN_0043a940(uVar1), (*(byte *)(iVar7 + 0x198) & 4) == 0)) {
    return 0;
  }
  if ((_DAT_005a192c & 1) == 0) {
    _DAT_005a192c = _DAT_005a192c | 1;
    DAT_005a191c = 0;
    _DAT_005a1920 = 0;
    _DAT_005a1924 = 0;
    _atexit((_func_4879 *)&LAB_0050b1c0);
  }
  iVar7 = FUN_0044ca20(iVar6,1 - *(int *)(param_1 + 0x2c),&DAT_005a191c);
  if (iVar7 < 1) {
LAB_0044523e:
    bVar2 = false;
  }
  else {
    iVar7 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    bVar2 = true;
    if ((*(byte *)(iVar7 + 0x198) & 8) == 0) goto LAB_0044523e;
  }
  uVar1 = *(undefined4 *)(param_1 + 0x28);
  iVar7 = FUN_0043a940(uVar1);
  if (*(int *)(iVar7 + 300) < 0) {
LAB_00445272:
    bVar5 = false;
  }
  else {
    iVar7 = FUN_0043a940(uVar1);
    cVar3 = FUN_0044bb10(*(undefined4 *)(iVar7 + 300));
    if (cVar3 != '\0') goto LAB_00445272;
    bVar5 = true;
  }
  iVar7 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  if ((((*(byte *)(iVar7 + 0x19a) & 4) != 0) || (bVar5)) || (bVar5 = false, bVar2)) {
    bVar5 = true;
  }
  iVar7 = *(int *)(iVar6 + 0x38);
  iVar8 = FUN_0044dbf0(iVar6,0);
  if (iVar7 < iVar8) {
    fVar9 = (float10)FUN_0044e160(param_1);
    bVar2 = true;
    if ((float10)_DAT_0051f764 < fVar9) goto LAB_004452c5;
  }
  bVar2 = false;
LAB_004452c5:
  if ((bVar5) || (bVar2)) {
    uVar1 = *(undefined4 *)(param_1 + 0x28);
    iVar7 = FUN_0043a940(uVar1);
    if ((*(char *)(iVar7 + 0x19b) != '\0') || ((*(int *)(param_1 + 0x6c) != param_2 || (bVar2)))) {
      if ((param_4 != '\0') &&
         ((iVar7 = FUN_0043a940(uVar1), *(char *)(*(int *)(iVar7 + 0x204) + 0x38) != '\0' &&
          (iVar7 = FUN_0043a940(uVar1), *(int *)(iVar7 + 300) < 0)))) {
        if ((_DAT_005a192c & 2) == 0) {
          _DAT_005a192c = _DAT_005a192c | 2;
          DAT_005a13ac = 0;
          DAT_005a13b0 = 0;
          _DAT_005a13b4 = 0;
          _atexit((_func_4879 *)&LAB_0050b180);
        }
        FUN_00451090(DAT_005a13ac,DAT_005a13b0);
        iVar7 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        iVar6 = FUN_0044eb30(&DAT_005a13ac,iVar6,*(undefined4 *)(param_1 + 0x24),
                             *(undefined4 *)(*(int *)(iVar7 + 0x204) + 0x30));
        if (iVar6 < 1) {
          return 0;
        }
      }
      if (param_3 != '\0') {
        FUN_0044dff0(param_1);
        FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        iVar6 = FUN_004f30a0();
        iVar7 = FUN_0044e6e0(1);
        if (iVar6 < iVar7) {
          return 0;
        }
      }
      uVar1 = *(undefined4 *)(param_1 + 0x28);
      iVar6 = FUN_0043a940(uVar1);
      if (0.0 < *(float *)(iVar6 + 0x164)) {
        FUN_0043a940(uVar1);
        iVar6 = FUN_004f30a0();
        if (iVar6 < 1) {
          return 0;
        }
      }
      return 1;
    }
  }
  return 0;
}



// ==== 4460d0  FUN_004460d0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall FUN_004460d0(int param_1,int param_2,int param_3)

{
  float fVar1;
  char cVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  undefined4 uVar6;
  int iVar7;
  int iVar8;
  int iVar9;
  undefined4 uVar10;
  undefined4 uVar11;
  code *pcVar12;
  void *pvVar13;
  uint uVar14;
  int *piVar15;
  int *unaff_FS_OFFSET;
  bool bVar16;
  float10 fVar17;
  undefined4 local_164;
  undefined4 local_160;
  undefined4 local_15c;
  undefined4 local_158;
  undefined4 local_154;
  undefined4 local_150;
  float local_14c;
  uint local_148;
  float local_144;
  int local_13c;
  void *local_138;
  int local_134;
  undefined4 local_130;
  void *local_128;
  int local_124;
  undefined4 local_120;
  int local_118;
  int local_114;
  int local_110;
  float local_10c;
  undefined4 local_108;
  int local_104;
  int local_100;
  int local_fc;
  uint local_f8;
  int local_f4;
  int local_f0;
  int local_ec;
  int local_e8;
  int local_e4;
  int local_e0;
  int local_dc;
  int local_d8;
  int local_d4;
  char local_d0;
  char local_cf;
  char local_ce;
  char local_cd;
  float local_cc;
  int *local_c8;
  char local_c2;
  char local_c1;
  int local_c0;
  float local_bc;
  int local_b8;
  int local_b4;
  float local_b0;
  uint local_ac;
  char local_a5;
  undefined1 local_a4 [28];
  undefined1 local_88 [28];
  undefined1 local_6c [28];
  undefined1 local_50 [28];
  void *local_34 [4];
  undefined4 local_24;
  uint local_20;
  uint local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_00502417;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_ac = 0;
  iVar8 = *(int *)(param_1 + 0x20);
  local_d4 = param_3;
  local_fc = param_2;
  local_b8 = param_1;
  local_18 = uVar4;
  if (((iVar8 == 0) || (iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)), iVar5 == 0)) ||
     (local_d4 == 0)) goto LAB_00447b67;
  iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_b4 = *(int *)(iVar5 + 0x204);
  if (local_b4 == 0) goto LAB_00447b67;
  if ((param_2 < 0) || (*(int *)(iVar8 + 0x44) - *(int *)(iVar8 + 0x40) >> 2 <= param_2)) {
    local_d8 = 0;
  }
  else {
    local_d8 = *(int *)(*(int *)(iVar8 + 0x40) + param_2 * 4);
  }
  iVar5 = FUN_004314e0(uVar4);
  local_e4 = iVar5;
  fVar17 = (float10)FUN_0044dfb0();
  *(float *)(iVar5 + 0x10) = (float)fVar17;
  uVar6 = FUN_0044d140(param_1);
  iVar8 = local_fc;
  *(undefined4 *)(iVar5 + 0x30) = uVar6;
  if (*(int *)(param_1 + 0x54) < *(int *)(local_b4 + 0xa0)) goto LAB_00447b67;
  *(int *)(param_1 + 0x54) = *(int *)(param_1 + 0x54) - *(int *)(local_b4 + 0xa0);
  local_148 = local_148 & 0xffffff00;
  local_c2 = '\0';
  if (0 < *(int *)(local_b4 + 0x1c)) {
    iVar5 = FUN_0044e6e0(1);
    iVar7 = FUN_0044dff0(param_1);
    if ((iVar7 < iVar5) &&
       (local_154 = *(undefined4 *)(local_d8 + 0x48),
       *(int *)(local_d8 + 0x4c) == *(int *)(param_1 + 0x4c))) {
      local_c2 = FUN_00448960(local_d4);
    }
  }
  local_a5 = '\0';
  iVar5 = FUN_0044e6e0(1);
  if (1 < iVar5) {
    local_a5 = '\x01';
  }
  local_138 = (void *)0x0;
  local_134 = 0;
  local_130 = 0;
  local_c1 = '\0';
  local_128 = (void *)0x0;
  local_124 = 0;
  local_120 = 0;
  local_8._0_1_ = 1;
  local_8._1_3_ = 0;
  if (((*(int *)(local_b4 + 0x2c) < 1) || (*(int *)(local_b4 + 0x30) < 1)) ||
     (*(char *)(local_b4 + 0x38) != '\0')) {
    if (local_c2 == '\0') {
      FUN_00445cd0(param_1,iVar8,local_d4);
    }
    else {
      FUN_004365b0();
      FUN_004363f0();
      param_1 = local_b8;
    }
  }
  else {
    local_c1 = '\x01';
    FUN_004365b0();
    FUN_0044eb30(&local_128,local_d8,*(undefined4 *)(param_1 + 0x24),
                 *(undefined4 *)(local_b4 + 0x30));
    iVar8 = local_124 - (int)local_128 >> 0x1f;
    uVar4 = 0;
    if ((local_124 - (int)local_128) / 0x14 + iVar8 != iVar8) {
      local_dc = 0;
      pvVar13 = local_128;
      do {
        if (*(int *)((int)pvVar13 + local_dc) != 0) {
          local_e8 = *(int *)(*(int *)((int)pvVar13 + local_dc) + 0x24);
          FUN_004363f0();
          pvVar13 = local_128;
          param_1 = local_b8;
        }
        local_dc = local_dc + 0x14;
        uVar4 = uVar4 + 1;
      } while (uVar4 < (uint)((local_124 - (int)pvVar13) / 0x14));
    }
  }
  if (local_a5 == '\0') {
    local_14c = *(float *)(local_b4 + 4);
  }
  else {
    local_14c = *(float *)(local_b4 + 8);
  }
  iVar5 = FUN_0044eab0();
  local_100 = iVar5;
  local_e8 = FUN_0045bc70(*(undefined4 *)(iVar5 + 0xc));
  iVar8 = local_d8;
  local_108 = FUN_0044d140(param_1);
  local_d0 = '\0';
  if ((*(int *)(iVar8 + 0x30) == 9) && (0.0 < *(float *)(local_b4 + 0x5c))) {
    iVar7 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28));
    local_b0 = *(float *)(iVar7 + 0x134);
    iVar8 = FUN_0044dbf0(iVar8,0);
    local_bc = (float)iVar8 / (float)(int)local_b0;
    local_108 = FUN_004f30a0();
    local_d0 = '\x01';
  }
  if (0 < *(int *)(local_b4 + 0x28)) {
    iVar8 = FUN_0044e6e0(1);
    iVar7 = FUN_0044dff0(param_1);
    if (iVar7 < iVar8) {
      FUN_00402aa0("spottingBuff");
      local_8._0_1_ = 2;
      uVar6 = FUN_0043a9b0(local_34);
      cVar2 = FUN_0044bb10(uVar6);
      local_8._0_1_ = 1;
      FUN_00402850();
      iVar5 = local_100;
      param_1 = local_b8;
      if (cVar2 == '\0') {
        local_108 = 0;
        *(undefined1 *)(local_e4 + 0xb4) = 1;
      }
    }
  }
  uVar6 = *(undefined4 *)(param_1 + 0x28);
  iVar8 = FUN_0043a940(uVar6);
  local_114 = *(int *)(iVar8 + 0x16c);
  if (local_114 < 0) {
    iVar8 = FUN_0043a940(uVar6);
    local_cf = '\0';
    if ((*(byte *)(iVar8 + 0x19e) & 1) != 0) goto LAB_0044652d;
  }
  else {
LAB_0044652d:
    local_cf = '\x01';
  }
  local_dc = 0;
  local_118 = 0;
  local_f0 = 0;
  local_104 = 0;
  local_110 = 0;
  local_f4 = 0;
  local_f8 = 0;
  if (local_134 - (int)local_138 >> 2 != 0) {
    do {
      iVar8 = *(int *)((int)local_138 + local_f8 * 4);
      iVar5 = *(int *)(param_1 + 0x20);
      if (((iVar8 < 0) || (*(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2 <= iVar8)) ||
         (iVar8 = *(int *)(*(int *)(iVar5 + 0x40) + iVar8 * 4), local_c0 = iVar8, iVar8 == 0))
      goto LAB_0044755f;
      local_a5 = iVar8 == local_d8;
      if (*(int *)(iVar8 + 0x30) == 9) {
        if (iVar8 == local_d8) {
          local_158 = *(undefined4 *)(iVar8 + 0x4c);
          local_15c = *(undefined4 *)(iVar8 + 0x48);
          FUN_0044f810(1,*(undefined4 *)(param_1 + 0x24));
          iVar8 = *(int *)(iVar8 + 0x28);
          iVar5 = FUN_0043a940(iVar8);
          if ((*(byte *)(iVar5 + 0x199) & 4) == 0) {
            local_110 = local_110 + 1;
          }
          if (local_cf != '\0') {
            iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
            if ((*(byte *)(iVar5 + 0x19e) & 1) != 0) {
              local_114 = iVar8;
            }
            local_bc = (float)FUN_00456b70(local_114,*(undefined4 *)(param_1 + 0x2c));
            iVar8 = *(int *)(param_1 + 0x20);
            iVar5 = FUN_00456c30();
            (**(code **)(**(int **)(iVar8 + 0x9c) + 0x94))(*(undefined4 *)(iVar5 + 0x24),&local_15c)
            ;
            if (*(int *)(iVar5 + 0x30) != 2) {
              cVar2 = FUN_004433d0();
              pcVar12 = *(code **)(*(int *)(iVar5 + 0x18) + 0x18);
              *(undefined4 *)(iVar5 + 0x30) = 2;
              cVar3 = (*pcVar12)();
              if (cVar3 != '\0') {
                cVar3 = FUN_004433d0();
                if (cVar3 == '\0') {
                  if (cVar2 != '\0') {
                    pcVar12 = *(code **)(**(int **)(iVar5 + 0x20) + 0x20);
                    goto LAB_004466c7;
                  }
                }
                else if (cVar2 == '\0') {
                  pcVar12 = *(code **)(**(int **)(iVar5 + 0x20) + 0x1c);
LAB_004466c7:
                  (*pcVar12)(iVar5);
                }
              }
            }
            FUN_00449180(100);
            iVar8 = FUN_004314e0();
            *(undefined4 *)(iVar8 + 0x10) = 0;
            *(undefined4 *)(iVar8 + 8) = 10;
            if (4 < *(uint *)(iVar8 + 0x90)) {
              **(uint **)(iVar8 + 0x80) = **(uint **)(iVar8 + 0x80) | 4;
              local_13c = 0;
            }
            FUN_00402aa0("phantom");
            local_8._0_1_ = 3;
            iVar5 = FUN_0043a9b0(local_34);
            iVar8 = local_114;
            bVar16 = local_114 == iVar5;
            local_8._0_1_ = 1;
            FUN_00402850();
            if (bVar16) {
              FUN_00402ea0();
              iVar8 = FUN_00402e30();
              if (1 < iVar8) {
                FUN_00402b70(0);
              }
            }
            else {
              FUN_00402aa0("ninja");
              uVar4 = local_ac;
              local_8 = CONCAT31(local_8._1_3_,4);
              uVar14 = local_ac | 1;
              local_ac = uVar14;
              iVar5 = FUN_0043a9b0(local_50);
              if (iVar8 == iVar5) {
LAB_00446831:
                local_a5 = '\x01';
              }
              else {
                FUN_00402aa0("wraith");
                local_8 = 5;
                uVar14 = uVar4 | 3;
                local_ac = uVar14;
                iVar5 = FUN_0043a9b0(local_6c);
                if (iVar8 == iVar5) goto LAB_00446831;
                FUN_00402aa0("bazooka");
                local_8 = 6;
                uVar14 = uVar4 | 7;
                local_ac = uVar14;
                iVar5 = FUN_0043a9b0(local_88);
                if (iVar8 == iVar5) goto LAB_00446831;
                FUN_00402aa0("chieftain");
                local_8 = 7;
                uVar14 = uVar4 | 0xf;
                local_ac = uVar14;
                iVar5 = FUN_0043a9b0(local_a4);
                local_a5 = '\0';
                if (iVar8 == iVar5) goto LAB_00446831;
              }
              if ((uVar14 & 8) != 0) {
                uVar14 = uVar14 & 0xfffffff7;
                local_ac = uVar14;
                FUN_00402850();
              }
              if ((uVar14 & 4) != 0) {
                uVar14 = uVar14 & 0xfffffffb;
                local_ac = uVar14;
                FUN_00402850();
              }
              if ((uVar14 & 2) != 0) {
                uVar14 = uVar14 & 0xfffffffd;
                local_ac = uVar14;
                FUN_00402850();
              }
              local_8._0_1_ = 1;
              local_8._1_3_ = 0;
              if ((uVar14 & 1) != 0) {
                local_ac = uVar14 & 0xfffffffe;
                FUN_00402850();
              }
              if (local_a5 != '\0') {
                FUN_00402b70(0);
              }
            }
          }
        }
      }
      else if (*(char *)(local_e4 + 0xb4) == '\0') {
        cVar2 = FUN_0044e840();
        if (cVar2 != '\0') {
          local_ec = FUN_004314e0();
          if ((_DAT_005a31d8 & 1) == 0) {
            _DAT_005a31d8 = _DAT_005a31d8 | 1;
            local_8._0_1_ = 9;
            FUN_00402aa0("shield");
            local_8._0_1_ = 10;
            DAT_005a31d4 = FUN_0043a9b0(local_34);
            FUN_00402850();
            local_8._0_1_ = 1;
          }
          local_ce = FUN_0044bb10(DAT_005a31d4);
          if (((*(char *)(local_b4 + 0xb0) != '\0') && (local_ce == '\0')) &&
             (cVar2 = FUN_0044c980(*(undefined4 *)(iVar8 + 0x2c)), cVar2 != '\0')) {
            if (4 < *(uint *)(local_ec + 0x7c)) {
              **(uint **)(local_ec + 0x6c) = **(uint **)(local_ec + 0x6c) | 8;
              local_13c = 0;
            }
            FUN_00402ea0();
            iVar5 = FUN_00402e50(0x42);
            if (iVar5 != 0) {
              FUN_00402b70(0);
            }
          }
          local_c8 = (int *)0x3f800000;
          local_bc = 0.0;
          cVar2 = FUN_0044eae0();
          iVar5 = local_b8;
          if (cVar2 != '\0') {
            local_bc = (float)FUN_0045bd10(*(undefined4 *)(local_100 + 0xc));
            if (0 < (int)local_bc) {
              FUN_00402b70(0);
            }
            iVar8 = local_c0;
            if (local_a5 != '\0') {
              local_c8 = *(int **)(local_b4 + 0x44);
            }
          }
          iVar7 = local_d8;
          local_160 = *(undefined4 *)(local_d8 + 0x4c);
          local_154 = *(undefined4 *)(iVar8 + 0x48);
          local_164 = *(undefined4 *)(local_d8 + 0x48);
          local_150 = *(undefined4 *)(iVar8 + 0x4c);
          fVar17 = (float10)FUN_0044e760(&local_154,&local_164);
          local_10c = (float)fVar17;
          if ((iVar8 != iVar7) &&
             (fVar17 = (float10)FUN_0044d9b0(iVar8), (float10)_DAT_0051f764 < fVar17)) {
            fVar17 = (float10)FUN_0044d9b0(iVar8);
            local_10c = (float)(((float10)1 - fVar17) * (float10)local_10c);
          }
          local_144 = 1.0;
          if ((0.0 < *(float *)(local_b4 + 0x20)) &&
             (*(int *)(iVar8 + 0x24) != *(int *)(iVar7 + 0x24))) {
            local_144 = *(float *)(local_b4 + 0x20);
          }
          local_cc = 1.0;
          if ((local_c1 != '\0') && (0.0 < *(float *)(local_b4 + 0x34))) {
            fVar17 = (float10)FUN_0044e160(iVar5);
            uVar4 = 0;
            fVar1 = (float)((fVar17 * (float10)_DAT_0052c3b8 + (float10)_DAT_0052c178) *
                           (float10)*(float *)(local_b4 + 0x34));
            local_b0 = fVar1;
            if (7 < (int)local_f8) {
              iVar8 = (local_f8 - 8 >> 3) + 1;
              uVar4 = iVar8 * 8;
              do {
                iVar8 = iVar8 + -1;
                local_b0 = fVar1 * local_cc * fVar1 * fVar1 * fVar1 * fVar1 * fVar1 * fVar1;
                local_cc = local_b0 * fVar1;
              } while (iVar8 != 0);
            }
            if (uVar4 < local_f8) {
              iVar8 = local_f8 - uVar4;
              do {
                iVar8 = iVar8 + -1;
                local_cc = fVar1 * local_cc;
              } while (iVar8 != 0);
            }
          }
          local_e0 = 0;
          if ((*(char *)(local_b4 + 0x74) != '\0') &&
             (cVar2 = FUN_0044e610(_DAT_0052c158), cVar2 != '\0')) {
            local_e0 = 1000000;
            FUN_00402aa0("warrior");
            local_8._0_1_ = 0xb;
            iVar8 = *(int *)(iVar5 + 0x28);
            iVar7 = FUN_0043a9b0(local_34);
            local_8._0_1_ = 1;
            FUN_00402850();
            if (iVar8 == iVar7) {
              FUN_00402ea0();
              iVar8 = (DAT_0059ee20 - DAT_0059ee1c) / 0x24;
              iVar7 = 0;
              if (iVar8 != 0) {
                piVar15 = (int *)(DAT_0059ee1c + 4);
                do {
                  if (*piVar15 == 0x29) {
                    iVar7 = iVar7 + 1;
                  }
                  piVar15 = piVar15 + 9;
                  iVar8 = iVar8 + -1;
                } while (iVar8 != 0);
                if (1 < iVar7) {
                  FUN_00402b70(0);
                }
              }
            }
          }
          local_cd = '\0';
          cVar2 = FUN_0044e610(_DAT_0052c158);
          if (cVar2 == '\0') {
            local_e0 = local_e0 + *(int *)(local_b4 + 0x48);
            local_cd = '\x01';
          }
          iVar8 = FUN_0044bde0(iVar5);
          local_e0 = local_e0 + iVar8;
          iVar7 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28));
          iVar8 = local_c0;
          if ((*(byte *)(iVar7 + 0x19e) & 2) != 0) {
            iVar7 = FUN_0044cf10(iVar5);
            if (iVar7 < 2) {
              iVar9 = 0;
            }
            else {
              local_b0 = (float)(iVar7 + -2);
              fVar17 = (float10)_CIpow();
              local_b0 = (float)fVar17;
              iVar9 = FUN_004f30a0();
            }
            local_e0 = local_e0 + iVar9;
            *(int *)(local_ec + 0xcc) = iVar7;
            if ((1 < iVar7) && (4 < *(uint *)(local_e4 + 0x90))) {
              **(uint **)(local_e4 + 0x80) = **(uint **)(local_e4 + 0x80) | 0x10;
              local_13c = 0;
            }
          }
          local_b0 = 1.0;
          if ((((0.0 < *(float *)(local_b4 + 0xac)) && (cVar2 = FUN_0044eae0(), cVar2 == '\0')) &&
              (iVar7 = FUN_0043a940(*(undefined4 *)(iVar8 + 0x28)),
              (*(byte *)(iVar7 + 0x19e) & 8) == 0)) &&
             (((*(int *)(iVar5 + 0x2c) == 0 && (*(int *)(iVar8 + 0x48) < *(int *)(iVar5 + 0x48))) ||
              ((*(int *)(iVar5 + 0x2c) == 1 && (*(int *)(iVar5 + 0x48) < *(int *)(iVar8 + 0x48))))))
             ) {
            local_b0 = *(float *)(local_b4 + 0xac);
            *(undefined1 *)(local_e4 + 0xb5) = 1;
          }
          local_13c = *(int *)(iVar8 + 0x38);
          local_b0 = local_10c * local_14c * local_144 * local_cc * local_b0 * (float)local_c8;
          iVar8 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28));
          uVar6 = *(undefined4 *)(iVar8 + 0x160);
          uVar10 = FUN_004f30a0();
          uVar11 = FUN_004f30a0(uVar6,uVar10);
          local_cc = (float)FUN_00448a70(uVar11,uVar6,uVar10);
          local_dc = local_dc + (int)local_cc;
          local_148 = CONCAT31(local_148._1_3_,1);
          if ((_DAT_005a31d8 & 2) == 0) {
            _DAT_005a31d8 = _DAT_005a31d8 | 2;
            DAT_005a1594 = 0;
            DAT_005a1598 = 0;
            DAT_005a159c = 0;
            _atexit((_func_4879 *)&LAB_0050b240);
          }
          FUN_004512f0(*(undefined4 *)(local_b4 + 0x60),*(undefined4 *)(local_b4 + 100));
          uVar4 = 0;
          if (DAT_005a1598 - DAT_005a1594 >> 2 != 0) {
            do {
              iVar8 = *(int *)(DAT_005a1594 + uVar4 * 4);
              if ((((-1 < iVar8) && ((local_a5 != '\0' || (*(char *)(local_b4 + 0x70) != '\0')))) &&
                  (local_ce == '\0')) &&
                 (cVar2 = FUN_0044b8d0(local_c0,iVar8,*(undefined4 *)(iVar5 + 0x24)), cVar2 != '\0')
                 ) {
                FUN_0044cc70(iVar5,*(undefined4 *)(local_c0 + 0x24),*(undefined4 *)(iVar5 + 0x2c));
              }
              uVar4 = uVar4 + 1;
            } while (uVar4 < (uint)(DAT_005a1598 - DAT_005a1594 >> 2));
          }
          iVar8 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28));
          if (((*(byte *)(iVar8 + 0x19e) & 2) != 0) &&
             (cVar2 = FUN_0044bb70(iVar5,0xd), cVar2 != '\0')) {
            if ((_DAT_005a31d8 & 4) == 0) {
              _DAT_005a31d8 = _DAT_005a31d8 | 4;
              DAT_005a31c4 = (int *)0x0;
              DAT_005a31c8 = (int *)0x0;
              _DAT_005a31cc = 0;
              _atexit((_func_4879 *)&LAB_0050b200);
            }
            FUN_0044ca20(iVar5,*(undefined4 *)(iVar5 + 0x2c),&DAT_005a31c4);
            local_c8 = DAT_005a31c4;
            if (DAT_005a31c4 != DAT_005a31c8) {
              local_bc = *(float *)(iVar5 + 0x20);
              do {
                iVar8 = *local_c8;
                if (((-1 < iVar8) &&
                    (iVar8 < *(int *)((int)local_bc + 0x44) - *(int *)((int)local_bc + 0x40) >> 2))
                   && (iVar8 = *(int *)(*(int *)((int)local_bc + 0x40) + iVar8 * 4), iVar8 != 0)) {
                  uVar6 = *(undefined4 *)(iVar8 + 0x28);
                  iVar7 = FUN_0043a940(uVar6);
                  if ((iVar7 != 0) && (iVar7 = FUN_0043a940(uVar6), *(int *)(iVar7 + 0x1fc) != 0)) {
                    FUN_0043a940(uVar6);
                    cVar2 = FUN_0048d030();
                    iVar5 = local_b8;
                    if (cVar2 != '\0') {
                      FUN_00402aa0("comboDebuff");
                      local_8._0_1_ = 0xc;
                      uVar6 = *(undefined4 *)(iVar8 + 0x2c);
                      uVar10 = *(undefined4 *)(local_c0 + 0x24);
                      FUN_0043a9b0(local_34);
                      FUN_0044cc70(local_b8,uVar10,uVar6);
                      local_8._0_1_ = 1;
                      FUN_00402850();
                      iVar5 = local_b8;
                      break;
                    }
                  }
                }
                local_c8 = local_c8 + 1;
              } while (local_c8 != DAT_005a31c8);
            }
          }
          fVar1 = local_cc;
          if (0x9c3 < (int)local_cc) {
            iVar8 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28));
            iVar8 = FUN_00401ba0(0,*(undefined4 *)(iVar8 + 0x1c),"ninja",5);
            if (iVar8 == 0) {
              FUN_00402b70(0);
            }
          }
          if (1999 < (int)fVar1) {
            FUN_00402b70(0);
          }
          if ((*(float *)(local_ec + 0x10) == 1.0) &&
             (fVar17 = (float10)FUN_0044dfb0(), (float10)0 == fVar17)) {
            iVar8 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28));
            cVar2 = FUN_004019f0(iVar8 + 0xc,"archer");
            if (cVar2 != '\0') {
              FUN_00402b70(0);
            }
          }
          iVar8 = FUN_00402f40(8);
          piVar15 = (int *)(iVar8 * 0x24 + 0x10 + DAT_0059ee1c);
          *piVar15 = *piVar15 + 1;
          FUN_004363f0();
          iVar5 = local_c0;
          iVar8 = (DAT_0059ee20 - DAT_0059ee1c) / 0x24;
          local_bc = 0.0;
          if (iVar8 != 0) {
            iVar7 = 0;
            piVar15 = (int *)(DAT_0059ee1c + 8);
            do {
              if ((piVar15[-1] == 8) &&
                 ((*(int *)(local_c0 + 0x24) < 0 || (*(int *)(local_c0 + 0x24) == *piVar15)))) {
                iVar7 = iVar7 + 1;
              }
              piVar15 = piVar15 + 9;
              iVar8 = iVar8 + -1;
            } while (iVar8 != 0);
            if (2 < iVar7) {
              FUN_00402b70(0);
            }
          }
          if ((local_cd == '\0') || ((int)local_cc < 1)) {
LAB_004472a5:
            bVar16 = false;
          }
          else {
            FUN_00402aa0("axethrower");
            local_8 = CONCAT31(local_8._1_3_,0xd);
            local_ac = local_ac | 0x10;
            iVar8 = *(int *)(local_b8 + 0x28);
            iVar7 = FUN_0043a9b0(local_34);
            if (iVar8 != iVar7) goto LAB_004472a5;
            bVar16 = true;
          }
          local_8._0_1_ = 1;
          local_8._1_3_ = 0;
          if (((local_ac & 0x10) != 0) && (local_ac = local_ac & 0xffffffef, 0xf < local_20)) {
            operator_delete(local_34[0]);
          }
          if (bVar16) {
            iVar8 = FUN_00402f40(0x2a);
            piVar15 = (int *)(iVar8 * 0x24 + 0x10 + DAT_0059ee1c);
            *piVar15 = *piVar15 + 1;
            FUN_004363f0();
            iVar8 = (DAT_0059ee20 - DAT_0059ee1c) / 0x24;
            iVar7 = 0;
            if (iVar8 != 0) {
              piVar15 = (int *)(DAT_0059ee1c + 4);
              do {
                if (*piVar15 == 0x2a) {
                  iVar7 = iVar7 + 1;
                }
                piVar15 = piVar15 + 9;
                iVar8 = iVar8 + -1;
              } while (iVar8 != 0);
              if (2 < iVar7) {
                FUN_00402b70(0);
              }
            }
          }
          uVar6 = *(undefined4 *)(iVar5 + 0x28);
          iVar8 = FUN_0043a940(uVar6);
          if (((*(byte *)(iVar8 + 0x199) & 4) == 0) &&
             (iVar8 = FUN_0043a940(uVar6), (*(byte *)(iVar8 + 0x19e) & 8) == 0)) {
            local_118 = local_118 + (int)local_cc;
          }
          if (0 < (int)local_cc) {
            local_f0 = local_f0 + 1;
            FUN_00450a60(local_d8,0 < *(int *)(local_b4 + 0x18));
            iVar5 = local_c0;
          }
          if ((*(char *)(local_b4 + 0x26) != '\0') && (local_a5 != '\0')) {
            FUN_00402aa0("spottingBuff");
            local_8 = CONCAT31(local_8._1_3_,0xe);
            iVar8 = FUN_0043a9b0(local_34);
            if ((-1 < iVar8) &&
               ((*(int *)(iVar5 + 0x50) != 0 &&
                (iVar7 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x48))(), 0 < iVar7)))) {
              iVar7 = 0;
              do {
                iVar9 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x4c))(iVar7);
                if ((iVar9 != 0) && (*(int *)(iVar9 + 0x28) == iVar8)) {
                  FUN_0044c630(*(undefined4 *)(iVar9 + 0x24));
                  break;
                }
                iVar7 = iVar7 + 1;
                iVar9 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x48))();
              } while (iVar7 < iVar9);
            }
            local_8._0_1_ = 1;
            FUN_00402850();
          }
          if ((*(int *)(iVar5 + 0x30) == 9) &&
             (iVar8 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28)),
             (*(byte *)(iVar8 + 0x199) & 0x10) != 0)) {
            FUN_0044f810(0,*(undefined4 *)(local_b8 + 0x24));
            *(undefined1 *)(local_ec + 0x34) = 1;
          }
          iVar8 = local_ec;
          fVar17 = (float10)FUN_0044dad0(iVar5);
          local_bc = (float)fVar17;
          if (0.0 < local_bc) {
            iVar7 = FUN_004f30a0();
            local_f4 = local_f4 + iVar7;
          }
          cVar2 = FUN_0044eae0();
          if (cVar2 != '\0') {
            fVar17 = (float10)(**(code **)(**(int **)(*(int *)(local_b8 + 0x20) + 0x9c) + 0xd4))
                                        (*(undefined4 *)(iVar5 + 0x2c));
            local_bc = (float)fVar17;
            iVar7 = FUN_004f30a0();
            local_f4 = local_f4 + iVar7;
          }
          *(int *)(iVar8 + 0x28) = *(int *)(iVar5 + 0x38) - local_13c;
          *(char *)(iVar8 + 0x68) = local_c1;
          if (local_c1 != '\0') {
            *(undefined4 *)(iVar8 + 0xbc) = *(undefined4 *)((int)local_128 + local_f8 * 0x14 + 0xc);
            *(undefined4 *)(iVar8 + 0xc0) = *(undefined4 *)((int)local_128 + local_f8 * 0x14 + 0x10)
            ;
          }
          param_1 = local_b8;
          if (*(int *)(iVar5 + 0x30) == 9) {
            local_104 = local_104 + 1;
            *(int *)(iVar8 + 0x2c) = *(int *)(DAT_005a08e0 + 0xc) * local_e8;
          }
        }
      }
      else {
        FUN_00402aa0("spottingBuff");
        local_8._0_1_ = 8;
        uVar6 = FUN_0043a9b0(local_34);
        local_8._0_1_ = 1;
        FUN_00402850();
        local_c8 = (int *)FUN_00456b70(uVar6,*(undefined4 *)(param_1 + 0x2c));
        if ((-1 < (int)local_c8) && (iVar8 = FUN_00456c30(), iVar8 != 0)) {
          *(undefined4 *)(iVar8 + 0x58) = *(undefined4 *)(param_1 + 0x24);
          iVar8 = FUN_0043a940(uVar6);
          if (*(char *)(*(int *)(iVar8 + 0x1fc) + 0x20) != '\0') {
            (**(code **)(**(int **)(*(int *)(param_1 + 0x20) + 0x9c) + 0xdc))
                      (uVar6,*(undefined4 *)(param_1 + 0x24),0xffffffff);
          }
          FUN_0044bef0(local_c8,local_d4);
        }
      }
LAB_0044755f:
      local_f8 = local_f8 + 1;
      iVar5 = local_100;
    } while (local_f8 < (uint)(local_134 - (int)local_138 >> 2));
  }
  if (local_c2 == '\0') {
    FUN_0044fd00();
  }
  local_c8 = (int *)0x0;
  if (0 < local_dc) {
    if ((DAT_0059edbc != 0) && (DAT_005a0958 != '\0')) {
      FUN_00480f00(*(undefined4 *)(DAT_0059edbc + 0x128),_DAT_0052c158);
      FUN_00480f00(*(undefined4 *)(DAT_0059edbc + 300),_DAT_0052c158);
      param_1 = local_b8;
    }
    if (((*(int *)(param_1 + 0x20) != 0) && (cVar2 = FUN_0045a780(), cVar2 != '\0')) &&
       (DAT_005a08e0 != 0)) {
      local_c8 = (int *)(*(int *)(DAT_005a08e0 + 8) * local_e8);
      *(int *)(iVar5 + 0x14) = *(int *)(iVar5 + 0x14) + (int)local_c8;
      if ((DAT_0059edbc != 0) && (local_c8 != (int *)0x0)) {
        FUN_00480f00(*(undefined4 *)(DAT_0059edbc + 300),_DAT_0052c158);
        param_1 = local_b8;
      }
    }
  }
  iVar8 = 0;
  if (0.0 < *(float *)(local_b4 + 0x40)) {
    FUN_0044e260(param_1);
    local_e8 = FUN_004f30a0();
    iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    iVar8 = local_e8;
    if ((*(byte *)(iVar5 + 0x199) & 8) != 0) {
      FUN_00450d40();
      iVar8 = local_e8;
      param_1 = local_b8;
    }
  }
  iVar5 = local_e4;
  iVar8 = iVar8 - local_f4;
  if (iVar8 < 0) {
    iVar7 = *(int *)(param_1 + 0x38);
    if (99 < iVar7) {
      if (iVar8 < 100 - iVar7) {
        iVar8 = 100 - iVar7;
      }
      goto LAB_00447702;
    }
  }
  else {
LAB_00447702:
    if (iVar8 < 1) {
      if (iVar8 < 0) {
        iVar7 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        iVar8 = FUN_00448a70(-iVar8,*(undefined4 *)(iVar7 + 0x160),0);
        piVar15 = (int *)(iVar5 + 0x28);
        *piVar15 = *piVar15 - iVar8;
      }
    }
    else {
      iVar8 = FUN_004490e0(iVar8);
      piVar15 = (int *)(iVar5 + 0x28);
      *piVar15 = *piVar15 + iVar8;
    }
  }
  if (local_f0 < 1) {
LAB_0044777d:
    bVar16 = false;
  }
  else {
    local_20 = 0xf;
    local_24 = 0;
    local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
    FUN_004029a0("tf2a-sniper",0xb);
    local_8 = CONCAT31(local_8._1_3_,0xf);
    local_ac = local_ac | 0x20;
    iVar8 = *(int *)(param_1 + 0x28);
    iVar5 = FUN_0043a9b0(local_34);
    if (iVar8 != iVar5) goto LAB_0044777d;
    bVar16 = true;
  }
  local_8 = 1;
  if (((local_ac & 0x20) != 0) && (local_ac = local_ac & 0xffffffdf, 0xf < local_20)) {
    operator_delete(local_34[0]);
  }
  if ((bVar16) && (iVar8 = FUN_0044e6e0(1), iVar8 == DAT_005a08c8 + -1)) {
    FUN_00402b70(0);
  }
  if (2 < local_f0) {
    iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    iVar8 = FUN_00401ba0(0,*(undefined4 *)(iVar8 + 0x1c),"wizard",6);
    if (iVar8 == 0) {
      FUN_00402aa0("scroll");
      local_8 = CONCAT31(local_8._1_3_,0x10);
      local_ac = local_ac | 0x40;
      uVar6 = FUN_0043a9b0(local_50);
      cVar2 = FUN_0044bb10(uVar6);
      param_1 = local_b8;
      if (cVar2 == '\0') goto LAB_0044783a;
      bVar16 = true;
    }
    else {
LAB_0044783a:
      bVar16 = false;
    }
    local_8._0_1_ = 1;
    local_8._1_3_ = 0;
    if ((local_ac & 0x40) != 0) {
      local_ac = local_ac & 0xffffffbf;
      FUN_00402850();
    }
    if (bVar16) {
LAB_00447926:
      FUN_00402b70(0);
    }
    else {
      iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
      cVar2 = FUN_004019f0(iVar8 + 0xc,"gunner");
      if (cVar2 != '\0') goto LAB_00447926;
      iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
      cVar2 = FUN_004019f0(iVar8 + 0xc,"voidmonk");
      if (cVar2 != '\0') goto LAB_00447926;
      FUN_00402aa0("tf2a-heavy");
      local_8._0_1_ = 0x11;
      iVar8 = *(int *)(param_1 + 0x28);
      iVar5 = FUN_0043a9b0(local_50);
      local_8._0_1_ = 1;
      FUN_00402850();
      if (iVar8 == iVar5) goto LAB_00447926;
      FUN_00402aa0("sh-sword");
      local_8._0_1_ = 0x12;
      iVar8 = *(int *)(param_1 + 0x28);
      iVar5 = FUN_0043a9b0(local_50);
      local_8._0_1_ = 1;
      FUN_00402850();
      if (iVar8 == iVar5) goto LAB_00447926;
    }
    iVar8 = local_f0;
    if (3 < local_f0) {
      iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
      cVar2 = FUN_004019f0(iVar5 + 0xc,"grenadier");
      if (cVar2 != '\0') {
        FUN_00402b70(0);
      }
    }
    if (iVar8 < 5) {
LAB_00447996:
      bVar16 = false;
    }
    else {
      FUN_00402aa0("chieftain");
      local_8 = CONCAT31(local_8._1_3_,0x13);
      local_ac = local_ac | 0x80;
      iVar8 = *(int *)(param_1 + 0x28);
      iVar5 = FUN_0043a9b0(local_50);
      if (iVar8 != iVar5) goto LAB_00447996;
      bVar16 = true;
    }
    local_8 = 1;
    if ((local_ac & 0x80) != 0) {
      local_ac = local_ac & 0xffffff7f;
      FUN_00402850();
    }
    if (bVar16) {
      FUN_00402b70(0);
    }
  }
  if (local_104 < 2) {
LAB_00447a16:
    bVar16 = false;
  }
  else {
    local_20 = 0xf;
    local_24 = 0;
    local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
    FUN_004029a0("tf2a-pyro",9);
    local_8 = CONCAT31(local_8._1_3_,0x14);
    local_ac = local_ac | 0x100;
    iVar8 = *(int *)(param_1 + 0x28);
    iVar5 = FUN_0043a9b0(local_34);
    if (iVar8 != iVar5) goto LAB_00447a16;
    bVar16 = true;
  }
  local_8 = 1;
  if (((local_ac & 0x100) != 0) && (local_ac = local_ac & 0xfffffeff, 0xf < local_20)) {
    operator_delete(local_34[0]);
  }
  if (bVar16) {
    FUN_00402b70(0);
  }
  if (2 < local_104) {
    iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    iVar8 = FUN_00401ba0(0,*(undefined4 *)(iVar8 + 0x1c),"bazooka",7);
    if (iVar8 == 0) {
      FUN_00402b70(0);
    }
  }
  if ((local_d0 == '\0') || (local_dc < 1000)) {
LAB_00447ada:
    bVar16 = false;
  }
  else {
    FUN_00402aa0("witch");
    local_8 = CONCAT31(local_8._1_3_,0x15);
    local_ac = local_ac | 0x200;
    iVar8 = *(int *)(param_1 + 0x28);
    iVar5 = FUN_0043a9b0(local_34);
    if (iVar8 != iVar5) goto LAB_00447ada;
    bVar16 = true;
  }
  local_8 = 1;
  if (((local_ac & 0x200) != 0) && (0xf < local_20)) {
    operator_delete(local_34[0]);
  }
  if (bVar16) {
    FUN_00402b70(0);
  }
  FUN_0044e890(local_148,1);
  *(int **)(local_e4 + 0x2c) = local_c8;
  if (local_128 != (void *)0x0) {
    operator_delete(local_128);
  }
  local_128 = (void *)0x0;
  local_124 = 0;
  local_120 = 0;
  if (local_138 != (void *)0x0) {
    operator_delete(local_138);
  }
LAB_00447b67:
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_18 ^ (uint)&stack0xfffffffc);
  return;
}



