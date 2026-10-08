// ==== 0042bb40  role=HP+Power+DamageType  FUN_0042bb40 ====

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



// ==== 0042d720  role=BigAttackMult+Power+DamageType  FUN_0042d720 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall FUN_0042d720(CCObject *param_1)

{
  undefined1 uVar1;
  byte bVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  int iVar6;
  int iVar7;
  CCShow *pCVar8;
  CCScheduler *pCVar9;
  float *pfVar10;
  void *pvVar11;
  double *pdVar12;
  CCEaseOut *pCVar13;
  CCFadeTo *pCVar14;
  CCNode *pCVar15;
  CCMoveBy *pCVar16;
  undefined4 *puVar17;
  CCObject *pCVar18;
  CCFiniteTimeAction *pCVar19;
  CCDelayTime *pCVar20;
  CCDelayTime *pCVar21;
  CCPoint *pCVar22;
  CCMoveTo *pCVar23;
  int *piVar24;
  int iVar25;
  CCScaleTo *pCVar26;
  CCFadeOut *pCVar27;
  CCCallFuncND *pCVar28;
  CCSpawn *pCVar29;
  CCSequence *pCVar30;
  CCDirector *this;
  basic_ostream<char,std::char_traits<char>_> *pbVar31;
  basic_ostream<char,struct_std::char_traits<char>_> *pbVar32;
  int *extraout_ECX;
  int *extraout_ECX_00;
  uint uVar33;
  float unaff_EBX;
  int *piVar34;
  CCObject *pCVar35;
  void *unaff_EDI;
  CCFiniteTimeAction *pCVar36;
  int *piVar37;
  int *unaff_FS_OFFSET;
  float10 fVar38;
  float fVar39;
  undefined4 uVar40;
  code *pcVar41;
  CCCallFuncND *pCVar42;
  bool bVar43;
  undefined4 uVar44;
  undefined4 uVar45;
  undefined4 uVar46;
  undefined8 *puVar47;
  CCObject *pCVar48;
  _func_basic_ostream<char,struct_std::char_traits<char>_>_ptr_basic_ostream<char,struct_std::char_traits<char>_>_ptr
  *p_Var49;
  undefined4 uStack_24c;
  CCObject *pCStack_248;
  CCObject *local_244;
  undefined8 local_240;
  float fStack_238;
  CCObject *local_234;
  CCObject *local_230;
  undefined4 uStack_22c;
  undefined8 local_228;
  int *piStack_220;
  CCObject *local_21c;
  undefined8 local_218;
  int *piStack_210;
  CCObject *pCStack_20c;
  CCObject *local_208;
  CCObject *local_204;
  CCCallFuncND *local_200;
  CCObject *pCStack_1fc;
  undefined1 auStack_1f8 [3];
  char cStack_1f5;
  CCObject *pCStack_1f4;
  CCFiniteTimeAction *pCStack_1f0;
  CCCallFuncND *pCStack_1ec;
  char local_1e5;
  double dStack_1e4;
  int iStack_1dc;
  int iStack_1d8;
  undefined4 uStack_1d4;
  undefined8 uStack_1d0;
  undefined4 uStack_1c8;
  undefined8 uStack_1bc;
  CCObject *local_1b4;
  int *piStack_1b0;
  int aiStack_1ac [3];
  float fStack_1a0;
  float fStack_19c;
  undefined8 uStack_198;
  undefined4 uStack_190;
  undefined4 uStack_18c;
  int iStack_188;
  int iStack_184;
  int iStack_180;
  int iStack_17c;
  undefined4 uStack_178;
  undefined4 uStack_174;
  int iStack_170;
  int iStack_16c;
  CCPoint aCStack_168 [8];
  CCPoint aCStack_160 [4];
  CCPoint aCStack_15c [8];
  CCPoint aCStack_154 [16];
  CCPoint aCStack_144 [4];
  CCPoint aCStack_140 [12];
  undefined1 auStack_134 [16];
  undefined1 auStack_124 [8];
  CCPoint aCStack_11c [16];
  CCPoint aCStack_10c [8];
  CCPoint aCStack_104 [8];
  undefined1 auStack_fc [16];
  CCPoint aCStack_ec [8];
  CCPoint aCStack_e4 [8];
  CCPoint aCStack_dc [8];
  undefined1 auStack_d4 [8];
  undefined1 auStack_cc [8];
  undefined1 auStack_c4 [28];
  undefined1 local_a8 [28];
  undefined1 local_8c [56];
  undefined1 local_54 [28];
  undefined1 auStack_38 [28];
  uint local_1c;
  int local_14;
  undefined1 *puStack_10;
  undefined4 local_c;
  
  local_c = 0xffffffff;
  puStack_10 = &LAB_00503851;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)&uStack_24c;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffda8;
  *unaff_FS_OFFSET = (int)&local_14;
  local_244 = (CCObject *)0x0;
  local_234 = param_1;
  if (DAT_0059edbc == 0) goto LAB_0042dc5c;
  iVar5 = *(int *)(param_1 + 0x1c);
  iVar25 = *(int *)(param_1 + 0x14);
  if (((iVar5 < 0) || (*(int *)(iVar25 + 0x44) - *(int *)(iVar25 + 0x40) >> 2 <= iVar5)) ||
     (pCVar18 = *(CCObject **)(*(int *)(iVar25 + 0x40) + iVar5 * 4), local_21c = pCVar18,
     pCVar18 == (CCObject *)0x0)) goto LAB_0042dc5c;
  local_200 = (CCCallFuncND *)FUN_00457680(uVar4);
  local_204 = (CCObject *)FUN_00457680();
  if ((local_200 == (CCCallFuncND *)0x0) || (local_204 == (CCObject *)0x0)) goto LAB_0042dc5c;
  iVar5 = FUN_00457480(5);
  if (iVar5 != 0) {
    FUN_0042aa30(1);
  }
  *(undefined4 *)(param_1 + 0x78) = 5;
  if (*(int *)(*(int *)(param_1 + 0x14) + 100) == 0) {
    *(CCObject **)(*(int *)(param_1 + 0x14) + 100) = param_1;
  }
  FUN_0042adc0();
  iVar5 = *(int *)(param_1 + 0x20);
  switch(iVar5) {
  case 2:
    pCVar35 = pCVar18 + 0x18;
    param_1[0x18] = (CCObject)0x1;
    local_208 = pCVar35;
    cVar3 = (**(code **)(*(int *)pCVar35 + 0x18))();
    if (cVar3 == '\0') {
      local_228 = (double)CONCAT44(local_228._4_4_,*(int *)pCVar35 + 0x10);
      uVar44 = cocos2d::CCPoint::CCPoint(aCStack_ec,0.0,0.0);
      (**(code **)(CCNode *)local_228)(uVar44);
    }
    if (*(int *)(pCVar18 + 0x1c) == 0) {
      local_218._0_4_ = (CCFiniteTimeAction *)0x0;
    }
    else {
      local_218._0_4_ = *(CCFiniteTimeAction **)(*(int *)(pCVar18 + 0x1c) + 0x28);
    }
    iVar5 = *(int *)(CCFiniteTimeAction *)local_218;
    pCStack_1f4 = param_1 + 0x3c;
    uVar44 = (**(code **)((int)*(float *)local_204 + 0x38))(auStack_fc,pCStack_1f4,1);
    (**(code **)(iVar5 + 0x48))(uVar44);
    FUN_0043a940(*(int *)(pCVar18 + 0x28));
    FUN_0044f5f0(pCVar18);
    FUN_004348f0(pCVar18);
    FUN_00431950(_DAT_0051f190);
    uStack_24c = (int *)((uint)uStack_24c & 0xffffff);
    local_218 = (double)((ulonglong)local_218._4_4_ << 0x20);
    pCVar18 = local_21c;
    if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 == 0) {
LAB_0042da4d:
      uStack_24c = (int *)((uint)uStack_24c & 0xffffff);
    }
    else {
      do {
        iVar5 = *(int *)(*(int *)(param_1 + 0x50) + (int)(CCFiniteTimeAction *)local_218 * 4);
        local_228 = (double)CONCAT44(local_228._4_4_,iVar5);
        if ((iVar5 != 0) && (iVar25 = FUN_00456c30(), iVar25 != 0)) {
          FUN_00435120(iVar5,0);
          FUN_00435280(0);
          if (*(char *)(iVar5 + 0x34) != '\0') {
            pCStack_1fc = (CCObject *)(iVar25 + 0x18);
            cVar3 = (**(code **)(*(int *)(iVar25 + 0x18) + 0x18))();
            if (cVar3 != '\0') {
              FUN_004496e0(0x15,pCStack_1f4,_DAT_00519ebc);
              if (*(int *)(iVar25 + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)(iVar25 + 0x1c) + 0x28);
              }
              uVar44 = 0;
              iVar5 = (**(code **)(*piVar24 + 0x10))(0);
              FUN_00434d60(param_1,iVar5 + 1,uVar44);
              iVar5 = (int)(CCNode *)local_228;
            }
            pCVar18 = pCStack_1fc;
            cVar3 = (**(code **)(*(int *)pCStack_1fc + 0x18))();
            if (cVar3 != '\0') {
              uVar44 = 0;
              (**(code **)(*(int *)pCVar18 + 8))(iVar5,0);
              FUN_0043f530(iVar5,uVar44);
            }
            uStack_24c = (int *)CONCAT13(1,(undefined3)uStack_24c);
          }
        }
        uVar4 = (int)(CCFiniteTimeAction *)local_218 + 1;
        local_218 = (double)CONCAT44(local_218._4_4_,uVar4);
      } while (uVar4 < (uint)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
      pCVar18 = local_21c;
      if (uStack_24c._3_1_ == '\0') goto LAB_0042da4d;
      FUN_00402aa0("wraith");
      pCVar18 = local_21c;
      local_c = 0;
      iVar5 = *(int *)(local_21c + 0x28);
      local_244 = (CCObject *)0x1;
      iVar25 = FUN_0043a9b0(auStack_c4);
      if (iVar5 != iVar25) goto LAB_0042da4d;
      uStack_24c = (int *)CONCAT13(1,(undefined3)uStack_24c);
    }
    local_c = 0xffffffff;
    if (((uint)local_244 & 1) != 0) {
      FUN_00402850();
    }
    uStack_1bc._0_4_ = 0xffffffff;
    uStack_1bc._4_4_ = -1;
    if (uStack_24c._3_1_ == '\0') {
      FUN_00449820(pCVar18,6,pCStack_1f4,0,&uStack_1bc);
    }
    else {
      FUN_00449820(pCVar18,0x23,pCStack_1f4,0,&uStack_1bc);
      iVar5 = *(int *)(pCVar18 + 0x1c);
      if (iVar5 == 0) {
        piVar24 = (int *)0x0;
        piVar37 = (int *)0x0;
      }
      else {
        piVar24 = *(int **)(iVar5 + 0x28);
        piVar37 = *(int **)(iVar5 + 0x28);
      }
      uVar46 = 0;
      uVar45 = 0;
      (**(code **)(*piVar24 + 0x10))(0,0);
      uVar44 = (**(code **)(*piVar37 + 0x44))();
      FUN_00434ff0(uVar44,uVar45,uVar46);
      uVar46 = 0;
      uVar45 = 1;
      uVar44 = 1;
      (**(code **)(*(int *)local_208 + 8))(1,1,0);
      FUN_0043f5c0(uVar44,uVar45,uVar46);
      param_1 = local_234;
    }
    iVar5 = FUN_0043a940(*(int *)(pCVar18 + 0x28));
    if (*(int *)(iVar5 + 0x180) == 0) {
      iVar5 = *(int *)(pCVar18 + 0x1c);
      if (iVar5 == 0) {
        piVar24 = (int *)0x0;
        piVar37 = (int *)0x0;
      }
      else {
        piVar24 = *(int **)(iVar5 + 0x28);
        piVar37 = *(int **)(iVar5 + 0x28);
      }
      uVar46 = 0;
      uVar45 = 0;
      (**(code **)(*piVar24 + 0x10))(0,0);
      uVar44 = (**(code **)(*piVar37 + 0x44))();
      FUN_00434ff0(uVar44,uVar45,uVar46);
    }
    iVar5 = 0;
    pCVar18 = param_1 + 0x84;
    do {
      FUN_00481dd0(DAT_0059edbc,*(undefined4 *)pCVar18,1,0);
      iVar5 = iVar5 + 1;
      pCVar18 = pCVar18 + 4;
      param_1 = local_234;
    } while (iVar5 < 2);
    break;
  case 3:
    pCVar35 = pCVar18 + 0x18;
    param_1[0x18] = (CCObject)0x1;
    local_208 = pCVar35;
    cVar3 = (**(code **)(*(int *)pCVar35 + 0x18))();
    if (cVar3 == '\0') {
      local_228 = (double)CONCAT44(local_228._4_4_,*(int *)pCVar35 + 0x10);
      uVar44 = cocos2d::CCPoint::CCPoint(aCStack_154,0.0,0.0);
      (**(code **)(CCNode *)local_228)(uVar44);
    }
    pCVar48 = param_1 + 0x3c;
    pCStack_1f4 = pCVar48;
    uVar44 = (**(code **)((int)*(float *)local_200 + 0xa8))(pCVar48);
    (**(code **)(*(int *)pCVar35 + 0x24))();
    FUN_00479050();
    pCStack_1ec = (CCCallFuncND *)(param_1 + 0x2c);
    iVar5 = FUN_0048b180();
    if ((iVar5 != 0) && (*(int *)(iVar5 + 0xc) == 7)) {
      FUN_00479050();
      FUN_0048b180();
    }
    local_230 = (CCObject *)
                ((*(int *)(param_1 + 0x40) - *(int *)(param_1 + 0x30)) *
                 (*(int *)(param_1 + 0x40) - *(int *)(param_1 + 0x30)) +
                (*(int *)pCStack_1fc - *(int *)pCStack_1ec) *
                (*(int *)pCStack_1fc - *(int *)pCStack_1ec));
    fVar38 = (float10)_CIsqrt();
    local_230 = (CCObject *)(float)fVar38;
    local_230 = (CCObject *)FUN_004f30a0();
    fStack_238 = (float)(int)local_230 * (float)_DAT_0052c5d0;
    if (*(int *)(pCVar18 + 0x1c) == 0) {
      piStack_220 = (int *)0x0;
    }
    else {
      piStack_220 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
    }
    iVar5 = *piStack_220;
    uVar46 = 1;
    uVar45 = (**(code **)(*(int *)local_208 + 0x38))(auStack_fc,pCStack_1ec,1);
    (**(code **)(iVar5 + 0x48))(uVar45);
    if ((char)((uint)uVar44 >> 0x18) == '\0') {
      uStack_1d4 = 0xffffffff;
      uStack_1d0 = (double)CONCAT44(uStack_1d0._4_4_,0xffffffff);
      FUN_00449820(pCVar18,8,pCStack_1fc,0,&uStack_1d4);
    }
    else {
      FUN_00431670(pCStack_1fc,&pCStack_248,0);
    }
    piVar24 = piStack_220;
    uVar40 = 1;
    uVar45 = 0;
    pCVar18 = pCStack_248;
    (**(code **)(*piStack_220 + 8))(0,1,pCStack_248);
    FUN_0043f5c0(uVar45,uVar40,pCVar18);
    (**(code **)(*piVar24 + 8))(1,1,pCStack_248);
    FUN_0043f5c0(uVar46,uVar44,pCVar48);
    pCVar35 = local_234;
    iVar5 = 0;
    pCVar18 = local_234 + 0x84;
    local_228 = (double)CONCAT44(local_228._4_4_,(float)local_230 * (float)_DAT_0052c130);
    do {
      FUN_00481dd0(DAT_0059edbc,*(undefined4 *)pCVar18,1,(CCNode *)local_228);
      iVar5 = iVar5 + 1;
      pCVar18 = pCVar18 + 4;
    } while (iVar5 < 2);
    local_218 = (double)((ulonglong)local_218 & 0xffffffff00000000);
    param_1 = local_234;
    if (*(int *)(pCVar35 + 0x54) - *(int *)(pCVar35 + 0x50) >> 2 != 0) {
      do {
        iVar5 = *(int *)(*(int *)(local_234 + 0x50) + (int)(CCFiniteTimeAction *)local_218 * 4);
        if ((iVar5 != 0) && (iVar25 = FUN_00456c30(), pCVar18 = local_234, iVar25 != 0)) {
          FUN_00435120(iVar5,local_230);
          FUN_00435280(local_230);
          if (*(char *)(iVar5 + 0x34) == '\0') {
            FUN_00434280(pCVar18,_DAT_00519ebc);
            if ((*(int *)(iVar5 + 0x28) != 0) &&
               (iVar5 = FUN_0043a940(*(undefined4 *)(iVar25 + 0x28)),
               (*(byte *)(iVar5 + 0x199) & 4) != 0)) {
              FUN_00432490(local_234,iVar25,_DAT_00519ebc);
            }
          }
          else {
            cVar3 = (**(code **)(*(int *)(iVar25 + 0x18) + 0x18))();
            if (cVar3 != '\0') {
              FUN_004496e0(0x15,pCStack_1f4,local_230);
              if (*(int *)(iVar25 + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)(iVar25 + 0x1c) + 0x28);
              }
              pCVar35 = local_230;
              iVar5 = (**(code **)(*piVar24 + 0x10))(local_230);
              FUN_00434d60(pCVar18,iVar5 + 1,pCVar35);
              bVar43 = false;
              pcVar41 = FUN_00434c10;
              pCVar35 = local_230;
              pCVar9 = cocos2d::CCScheduler::sharedScheduler();
              cocos2d::CCScheduler::scheduleSelector(pCVar9,pcVar41,pCVar18,(float)pCVar35,bVar43);
            }
          }
        }
        uVar4 = (int)(CCFiniteTimeAction *)local_218 + 1;
        local_218 = (double)CONCAT44(local_218._4_4_,uVar4);
        param_1 = local_234;
      } while (uVar4 < (uint)(*(int *)(local_234 + 0x54) - *(int *)(local_234 + 0x50) >> 2));
    }
    break;
  case 4:
    local_1b4 = (CCObject *)FUN_00456c30();
    if (local_1b4 == (CCObject *)0x0) goto LAB_0042dc5c;
    param_1[0x18] = (CCObject)0x1;
    cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
    if (cVar3 == '\0') {
      local_228 = (double)CONCAT44(local_228._4_4_,*(int *)(pCVar18 + 0x18) + 0x10);
      uVar44 = cocos2d::CCPoint::CCPoint(aCStack_144,0.0,0.0);
      (**(code **)(CCNode *)local_228)(uVar44);
    }
    if (*(int *)(pCVar18 + 0x1c) == 0) {
      local_218._0_4_ = (CCFiniteTimeAction *)0x0;
    }
    else {
      local_218._0_4_ = *(CCFiniteTimeAction **)(*(int *)(pCVar18 + 0x1c) + 0x28);
    }
    iVar5 = *(int *)(CCFiniteTimeAction *)local_218;
    dStack_1e4 = (double)CONCAT44(dStack_1e4._4_4_,param_1 + 0x2c);
    uVar44 = (**(code **)((int)*(float *)local_200 + 0x38))(auStack_cc,param_1 + 0x2c,1);
    (**(code **)(iVar5 + 0x48))(uVar44);
    uVar1 = FUN_00435d10();
    uStack_22c = (int *)CONCAT13(uVar1,(undefined3)uStack_22c);
    cStack_1f5 = FUN_00435df0();
    local_1e5 = FUN_00435eb0();
    uVar1 = FUN_00435f70();
    uStack_24c = (int *)CONCAT13(uVar1,(undefined3)uStack_24c);
    local_204 = (CCObject *)0x0;
    iStack_1d8 = 0;
    local_244 = (CCObject *)0x0;
    if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 != 0) {
      local_218._0_4_ = *(CCFiniteTimeAction **)(param_1 + 0x50);
      do {
        iVar5 = *(int *)(CCFiniteTimeAction *)local_218;
        if (((iVar5 != 0) && (iVar25 = FUN_00456c30(), iVar25 != 0)) &&
           (*(int *)(iVar25 + 0x2c) != *(int *)(pCVar18 + 0x2c))) {
          if (*(int *)(iVar5 + 0x28) < 0) {
            local_204 = local_204 + 1;
          }
          cVar3 = FUN_00429d90();
          if (cVar3 != '\0') {
            iStack_1d8 = iStack_1d8 + 1;
          }
        }
        local_218._0_4_ = (CCFiniteTimeAction *)((int)(CCFiniteTimeAction *)local_218 + 4);
        local_244 = local_244 + 1;
      } while (local_244 < (CCObject *)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
    }
    pCStack_248 = (CCObject *)0x9;
    iVar5 = FUN_0043a940(*(int *)(pCVar18 + 0x28));
    local_208 = *(CCObject **)(iVar5 + 0x204);
    iStack_1dc = FUN_004314a0();
    uVar44 = FUN_004314a0();
    local_218 = (double)CONCAT44(local_218._4_4_,uVar44);
    if ((local_208 == (CCObject *)0x0) || (iStack_1dc == 0)) goto LAB_0042dc5c;
    pCStack_1f4 = param_1 + 0x3c;
    uVar4 = *(int *)pCStack_1f4 - *dStack_1e4._0_4_ >> 0x1f;
    uVar33 = *(int *)(param_1 + 0x40) - dStack_1e4._0_4_[1] >> 0x1f;
    bVar43 = 1 < (int)(((*(int *)pCStack_1f4 - *dStack_1e4._0_4_ ^ uVar4) - uVar4) +
                      ((*(int *)(param_1 + 0x40) - dStack_1e4._0_4_[1] ^ uVar33) - uVar33));
    local_200 = (CCCallFuncND *)CONCAT31(local_200._1_3_,bVar43);
    if (bVar43) {
LAB_0042e1f1:
      iVar5 = FUN_004492a0(9,iStack_1dc,0);
LAB_0042e348:
      if ((iVar5 == 10) || (iVar5 == 0x27)) {
        pCStack_1f0 = (CCFiniteTimeAction *)CONCAT31(pCStack_1f0._1_3_,1);
        pCVar19 = pCStack_1f0;
        pCStack_1f0._0_1_ = '\x01';
        cVar3 = (char)pCStack_1f0;
        pCStack_1f0 = pCVar19;
      }
      else {
LAB_0042e352:
        pCStack_1f0 = (CCFiniteTimeAction *)((uint)pCStack_1f0 & 0xffffff00);
        cVar3 = '\0';
      }
    }
    else {
      iVar5 = *(int *)(pCVar18 + 0x28);
      iVar25 = FUN_0043a940(iVar5);
      if ((1 < *(int *)(iVar25 + 0x14c)) && (*(int *)(local_208 + 0xc) == -1)) {
        local_200 = (CCCallFuncND *)CONCAT31(local_200._1_3_,1);
        goto LAB_0042e1f1;
      }
      iVar25 = FUN_0043a940(iVar5);
      iVar5 = iStack_1dc;
      if ((((iVar25 == 0) || (iVar25 = *(int *)(iVar25 + 0x128), iVar25 < 0)) ||
          (DAT_0059f40c - DAT_0059f408 >> 2 <= iVar25)) ||
         (*(int *)(DAT_0059f408 + iVar25 * 4) == 0)) goto LAB_0042e352;
      local_244 = (CCObject *)FUN_0044d140(pCVar18);
      if (0 < (int)*(CCObject **)(iVar5 + 0x30)) {
        local_244 = *(CCObject **)(iVar5 + 0x30);
      }
      iVar5 = *(int *)(pCVar18 + 0x28);
      iVar25 = FUN_0043a940(iVar5);
      pCStack_1fc = *(CCObject **)(iVar25 + 0x194);
      iVar5 = FUN_0043a940(iVar5);
      local_228 = (double)CONCAT44(local_228._4_4_,*(int *)(iVar5 + 0x140));
      fVar39 = (float)*(int *)(iVar5 + 0x140) * (float)pCStack_1fc;
      if (*(uint *)(iStack_1dc + 0x90) < 5) {
        bVar2 = 0;
      }
      else {
        uStack_1d0 = (double)((ulonglong)uStack_1d0 & 0xffffffff);
        bVar2 = (byte)(**(uint **)(iStack_1dc + 0x80) >> 4) & 1;
      }
      if ((fVar39 < (float)(int)local_244 != (fVar39 == (float)(int)local_244)) || (bVar2 != 0)) {
        iVar5 = 10;
        iVar25 = FUN_00443710();
        if (((*(int **)(iVar25 + 0x9c) != (int *)0x0) &&
            ((iVar25 = **(int **)(iVar25 + 0x9c), -1 < iVar25 &&
             (iVar25 < DAT_0059f484 - DAT_0059f480 >> 2)))) &&
           (*(int *)(DAT_0059f480 + iVar25 * 4) != 0)) {
          iVar5 = 0x27;
        }
        goto LAB_0042e348;
      }
      (**(code **)(*(int *)(pCVar18 + 0x18) + 8))();
      cVar3 = '\0';
      pCStack_1f0 = (CCFiniteTimeAction *)((uint)pCStack_1f0 & 0xffffff00);
    }
    iVar5 = iStack_1dc;
    pCVar35 = local_208;
    if (*(int *)(iStack_1dc + 0x60) < *(int *)(iStack_1dc + 100)) {
      local_218 = (double)((ulonglong)local_218 & 0xffffffff00000000);
      local_244 = (CCObject *)0x0;
      pCStack_248 = (CCObject *)0x22;
      cVar3 = FUN_00449720(dStack_1e4._0_4_,pCStack_1f4,&local_218,&local_244);
      if (cVar3 != '\0') {
        local_228 = (double)CONCAT44(local_228._4_4_,*(undefined4 *)(iVar5 + 100));
        if (*(int *)(pCVar18 + 0x1c) == 0) {
          pCVar15 = (CCNode *)0x0;
        }
        else {
          pCVar15 = *(CCNode **)(*(int *)(pCVar18 + 0x1c) + 0x28);
        }
        cocos2d::CCNode::stopAllActions(pCVar15);
        if (*(int *)(pCVar18 + 0x1c) == 0) {
          pCVar15 = (CCNode *)0x0;
        }
        else {
          pCVar15 = *(CCNode **)(*(int *)(pCVar18 + 0x1c) + 0x28);
        }
        uVar44 = 0;
        pCVar28 = cocos2d::CCCallFuncND::actionWithTarget(param_1,FUN_00434b80,(CCNode *)local_228);
        FUN_00443750(0x22,0,0,_DAT_0052c158,0xffffffff,0,_DAT_00519e40,local_244,pCVar28,uVar44);
        uVar44 = FUN_00497870();
        pCVar19 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)local_218,uVar44);
        cocos2d::CCNode::runAction(pCVar15,(CCAction *)pCVar19);
        iVar5 = iStack_1dc;
      }
    }
    else {
      if ((((uStack_22c._3_1_ == '\0') && (uStack_24c._3_1_ == '\0')) &&
          (*(char *)(iStack_1dc + 0xb4) == '\0')) && (*(char *)(iStack_1dc + 0xb5) == '\0')) {
        if ((cStack_1f5 == '\0') && (local_1e5 == '\0')) {
          if (0 < *(int *)(local_208 + 0x1c)) {
            cVar3 = FUN_00429d90();
            if (cVar3 != '\0') {
              pCStack_248 = (CCObject *)0x32;
              goto LAB_0042e589;
            }
            cVar3 = (char)pCStack_1f0;
          }
          if ((pCVar35[0x75] == (CCObject)0x0) || ((int)local_204 < 2)) {
            if ((*(int *)(pCVar35 + 0x18) < 1) || (iStack_1d8 < 1)) {
              iVar25 = FUN_0043a940(*(int *)(pCVar18 + 0x28));
              if ((((*(byte *)(iVar25 + 0x199) & 8) == 0) ||
                  ((CCFiniteTimeAction *)local_218 == (CCFiniteTimeAction *)0x0)) ||
                 (*(int *)((int)(CCFiniteTimeAction *)local_218 + 8) != 9)) {
                if ((char)local_200 == '\0') {
                  if (*(CCObject **)(pCVar35 + 0xc) != (CCObject *)0xffffffff) {
                    pCStack_248 = *(CCObject **)(pCVar35 + 0xc);
                  }
                }
                else if (*(CCObject **)(pCVar35 + 0x10) != (CCObject *)0xffffffff) {
                  pCStack_248 = *(CCObject **)(pCVar35 + 0x10);
                }
              }
              else {
                pCStack_248 = (CCObject *)0x22;
              }
            }
            else {
              pCStack_248 = (CCObject *)((-(uint)(cVar3 != '\0') & 0x1b) + 0x16);
            }
          }
          else if (cVar3 == '\0') {
            pCStack_248 = (CCObject *)((((int)local_204 < 4) - 1 & 0x1a) + 0x16);
          }
          else {
            pCStack_248 = (CCObject *)0x31;
          }
        }
        else {
          pCStack_248 = (CCObject *)((-(uint)(cVar3 != '\0') & 0xfffffff4) + 0x16);
        }
      }
      else {
        pCStack_248 = (CCObject *)0x16;
        local_200 = (CCCallFuncND *)((uint)local_200 & 0xffffff00);
      }
LAB_0042e589:
      pCVar35 = (CCObject *)FUN_004492a0(pCStack_248,iVar5,0);
      if (pCVar35 != (CCObject *)0x9) {
        pCStack_248 = pCVar35;
      }
      puVar47 = (undefined8 *)(iVar5 + 0x20);
      cVar3 = FUN_00429d90();
      if (cVar3 == '\0') {
        uStack_1bc._0_4_ = 0xffffffff;
        uStack_1bc._4_4_ = -1;
        puVar47 = &uStack_1bc;
      }
      FUN_00449820(pCVar18,pCStack_248,dStack_1e4._0_4_,0,puVar47);
    }
    local_230 = _DAT_0051f070;
    if ((_DAT_005a3250 & 1) == 0) {
      _DAT_005a3250 = _DAT_005a3250 | 1;
      DAT_005a13cc = 0;
      DAT_005a13d0 = 0;
      DAT_005a13d4 = 0;
      _atexit((_func_4879 *)&LAB_0050b0c0);
    }
    FUN_004365b0();
    pCVar18 = local_21c;
    pCStack_1fc = _DAT_0052c158;
    iVar25 = FUN_00443710();
    if ((iVar25 != 0) && (iVar25 = FUN_00443710(), pCStack_248 < (CCObject *)0x34)) {
      iVar25 = *(int *)(iVar25 + (int)pCStack_248 * 4);
      local_228 = (double)CONCAT44(local_228._4_4_,iVar25);
      iVar5 = iStack_1dc;
      if (iVar25 != 0) {
        uStack_1d0 = 0.0;
        uStack_1c8 = 0;
        local_c = 1;
        FUN_00498590(iVar25,4);
        piVar24 = (int *)uStack_1d0;
        iVar5 = uStack_1d0._4_4_ - (int)(int *)uStack_1d0 >> 2;
        if (iVar5 != 0) {
          local_230 = *(CCObject **)(((int *)uStack_1d0)[iVar5 + -1] + 4);
          iVar5 = iVar5 + -1;
          if (-1 < iVar5) {
            do {
              if (iVar5 == 0) {
                local_244 = *(CCObject **)(*piVar24 + 4);
              }
              else {
                local_244 = (CCObject *)
                            (*(float *)(piVar24[iVar5] + 4) - *(float *)(piVar24[iVar5 + -1] + 4));
              }
              FUN_004366c0(DAT_005a13cc,&local_244);
              iVar5 = iVar5 + -1;
            } while (-1 < iVar5);
            iVar25 = (int)(CCNode *)local_228;
          }
        }
        FUN_004365b0();
        FUN_00498590(iVar25,5);
        if (uStack_1d0._4_4_ - (int)(int *)uStack_1d0 >> 2 != 0) {
          pCStack_1fc = *(CCObject **)(*(int *)uStack_1d0 + 4);
        }
        local_c = 0xffffffff;
        FUN_004790d0();
        pCVar18 = local_21c;
        iVar5 = iStack_1dc;
      }
    }
    iVar25 = *(int *)(pCVar18 + 0x28);
    iVar6 = FUN_0043a940(iVar25);
    pCVar35 = pCStack_1f4;
    if (((char)pCStack_1f0 == '\0') || (iVar7 = *(int *)(iVar6 + 0x20c), iVar7 == 0)) {
      iVar7 = *(int *)(iVar6 + 0x208);
    }
    if ((char)local_200 == '\0') {
      iVar25 = FUN_0043a940(iVar25);
      pCVar35 = local_21c;
      if (((*(byte *)(iVar25 + 0x19c) & 8) != 0) &&
         (uVar4 = DAT_005a13d0 - DAT_005a13cc >> 2, uVar4 != 0)) {
        uVar33 = 0;
        local_218 = (double)((ulonglong)local_218 & 0xffffffff00000000);
        if (uVar4 != 0) {
          do {
            fVar39 = *(float *)(DAT_005a13cc + uVar33 * 4) + (float)(CCFiniteTimeAction *)local_218;
            local_218 = (double)CONCAT44(local_218._4_4_,fVar39);
            local_228 = (double)CONCAT71(local_228._1_7_,uVar33 != uVar4 - 1);
            FUN_00433700(pCStack_1f0,(CCNode *)local_228,fVar39);
            uVar33 = uVar33 + 1;
            uVar4 = DAT_005a13d0 - DAT_005a13cc >> 2;
            pCVar18 = pCVar35;
            iVar5 = iStack_1dc;
          } while (uVar33 < uVar4);
        }
      }
    }
    else if (((iVar7 != 0) && (*(int *)(iVar7 + 0xd0) != 2)) &&
            (((char)pCStack_1f0 == '\0' || (*(char *)(iVar7 + 0xe0) == '\0')))) {
      local_218 = (double)((ulonglong)local_218 & 0xffffffff00000000);
      uVar4 = 0;
      if (DAT_005a13d0 - DAT_005a13cc >> 2 != 0) {
        uVar44 = dStack_1e4._0_4_;
        do {
          fVar39 = *(float *)(DAT_005a13cc + uVar4 * 4) + (float)(CCFiniteTimeAction *)local_218;
          local_218 = (double)CONCAT44(local_218._4_4_,fVar39);
          FUN_00432a10(uVar44,pCVar35,fVar39);
          uVar4 = uVar4 + 1;
          pCVar18 = local_21c;
          iVar5 = iStack_1dc;
        } while (uVar4 < (uint)(DAT_005a13d0 - DAT_005a13cc >> 2));
      }
    }
    pCVar35 = local_234;
    FUN_00435280(0);
    iVar25 = FUN_0043a940(*(int *)(pCVar18 + 0x28));
    local_228 = (double)CONCAT44(local_228._4_4_,*(undefined4 *)(iVar25 + 0x160));
    cStack_1f5 = *(float *)(iVar5 + 0x14) < *(float *)(iVar5 + 0x10);
    if (*(int *)(pCVar18 + 0x1c) == 0) {
      piVar24 = (int *)0x0;
    }
    else {
      piVar24 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
    }
    puVar17 = (undefined4 *)(**(code **)(*piVar24 + 0x44))();
    uStack_190 = *puVar17;
    uStack_18c = puVar17[1];
    piStack_1b0 = (int *)0x0;
    aiStack_1ac[0] = 0;
    aiStack_1ac[1] = 0;
    local_c = 2;
    local_244 = (CCObject *)0x0;
    if (*(int *)(pCVar35 + 0x54) - *(int *)(pCVar35 + 0x50) >> 2 != 0) {
      do {
        iVar5 = *(int *)(*(int *)(local_234 + 0x50) + (int)local_244 * 4);
        dStack_1e4 = (double)CONCAT44(dStack_1e4._4_4_,iVar5);
        if (iVar5 != 0) {
          local_218 = (double)CONCAT44(local_218._4_4_,iVar5 + 4);
          pCVar18 = (CCObject *)FUN_00456c30();
          pCStack_20c = pCVar18;
          if (pCVar18 != (CCObject *)0x0) {
            pCVar35 = pCVar18 + 0x18;
            iStack_1d8 = 0;
            local_204 = pCVar35;
            cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
            if (cVar3 != '\0') {
              iStack_1d8 = (**(code **)((int)*(float *)pCVar35 + 8))();
            }
            pCStack_248 = local_230;
            iVar25 = FUN_0043a940(*(int *)(local_21c + 0x28));
            if (((*(int *)(iVar25 + 0x16c) == *(int *)(local_1b4 + 0x28)) &&
                (*(int *)(iVar5 + 8) == 10)) ||
               ((4 < *(uint *)(iVar5 + 0x90) &&
                (local_240 = (double)((ulonglong)local_240 & 0xffffffff),
                (**(uint **)(iVar5 + 0x80) >> 2 & 1) != 0)))) {
              cVar3 = (**(code **)((int)*(float *)pCVar35 + 0x18))();
              if (cVar3 == '\0') {
                fVar39 = *(float *)local_204;
                uVar44 = (**(code **)(**(int **)(pCVar18 + 0x44) + 0x38))
                                   (auStack_134,iVar5 + 0x18,1);
                (**(code **)((int)fVar39 + 0x10))(uVar44);
                pCVar35 = local_204;
              }
              uVar44 = (**(code **)(**(int **)(pCVar18 + 0x44) + 0xa8))(iVar5 + 0x18);
              (**(code **)((int)*(float *)pCVar35 + 0x24))(uVar44);
              if (*(int *)(pCVar18 + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
              }
              (**(code **)(*piVar24 + 0x78))(0);
              if (*(int *)(pCVar18 + 0x1c) == 0) {
                local_218 = (double)((ulonglong)local_218._4_4_ << 0x20);
              }
              else {
                local_218 = (double)CONCAT44(local_218._4_4_,
                                             *(undefined4 *)(*(int *)(pCVar18 + 0x1c) + 0x28));
              }
              uVar46 = 0;
              uVar45 = 0;
              fVar39 = _DAT_00519e40;
              uVar44 = FUN_00449220(0,1);
              FUN_00443750(0x18,0,0,_DAT_0052c158,uVar44,uVar45,fVar39,uVar46);
              uVar44 = FUN_00497870();
              pCVar8 = cocos2d::CCShow::action();
              pCVar20 = cocos2d::CCDelayTime::actionWithDuration((float)local_230);
              pCVar19 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar20,pCVar8,uVar44);
              cocos2d::CCNode::runAction
                        ((CCNode *)(CCFiniteTimeAction *)local_218,(CCAction *)pCVar19);
              if (iStack_1d8 != 0) {
                FUN_0043f530(iVar5,local_230);
              }
            }
            else if (iStack_1d8 != 0) {
              if (*(int *)(pCStack_20c + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)(pCStack_20c + 0x1c) + 0x28);
              }
              puVar17 = (undefined4 *)(**(code **)(*piVar24 + 0x44))();
              uStack_1bc._0_4_ = *puVar17;
              uStack_1bc._4_4_ = puVar17[1];
              if ((_DAT_005a3250 & 2) == 0) {
                _DAT_005a3250 = _DAT_005a3250 | 2;
                DAT_005a13bc = (float *)0x0;
                DAT_005a13c0 = 0;
                DAT_005a13c4 = 0;
                _atexit((_func_4879 *)&LAB_0050b080);
              }
              FUN_0049b000();
              FUN_004362a0();
              if (*(char *)(iVar5 + 0x68) == '\0') {
                if ((char)local_200 != '\0') {
                  iVar25 = FUN_0043a940(*(int *)(local_21c + 0x28));
                  pCVar18 = local_1b4;
                  if (((char)pCStack_1f0 == '\0') || (iVar6 = *(int *)(iVar25 + 0x20c), iVar6 == 0))
                  {
                    iVar6 = *(int *)(iVar25 + 0x208);
                  }
                  if (*(float *)(local_208 + 0x20) <= 0.0) {
                    piVar24 = (int *)FUN_00443700();
                    pfVar10 = (float *)(**(code **)(*piVar24 + 0x44))();
                    fStack_1a0 = *pfVar10;
                    fStack_19c = pfVar10[1];
                    fVar39 = cocos2d::ccpDistance((CCPoint *)&uStack_190,(CCPoint *)&fStack_1a0);
                    local_218 = (double)CONCAT44(local_218._4_4_,fVar39);
                    if (pCStack_20c != pCVar18) {
                      fVar39 = cocos2d::ccpDistance((CCPoint *)&uStack_1bc,(CCPoint *)&fStack_1a0);
                      fVar39 = fVar39 * (float)_DAT_0052c5d0 +
                               (float)(CCFiniteTimeAction *)local_218;
                      goto LAB_0042eca4;
                    }
                  }
                  else {
                    fVar39 = cocos2d::ccpDistance((CCPoint *)&uStack_190,(CCPoint *)&uStack_1bc);
LAB_0042eca4:
                    local_218 = (double)CONCAT44(local_218._4_4_,fVar39);
                  }
                  if (iVar6 != 0) {
                    local_240 = (double)CONCAT44(local_240._4_4_,*(float *)(iVar6 + 200));
                    if (0.0 < *(float *)(iVar6 + 200)) {
                      fVar38 = (float10)FUN_00433680((CCFiniteTimeAction *)local_218);
                      fVar39 = (float)fVar38;
                      local_218 = (double)CONCAT44(local_218._4_4_,fVar39);
                      if ((uint)(DAT_005a13c0 - (int)DAT_005a13bc >> 2) < 2) {
                        pCStack_248 = (CCObject *)(fVar39 + (float)local_230);
                      }
                      else {
                        *DAT_005a13bc = fVar39 + *DAT_005a13bc;
                      }
                    }
                  }
                }
              }
              else {
                pCStack_248 = (CCObject *)
                              ((float)*(int *)(iVar5 + 0xc0) * (float)_DAT_0052c2a8 +
                              (float)local_230);
                FUN_004363f0();
                iVar5 = (int)dStack_1e4._0_4_;
              }
              if (((*(char *)(iVar5 + 0x34) == '\0') || (*(int *)(iVar5 + 0x28) != 0)) ||
                 (cVar3 = (**(code **)((int)*(float *)local_204 + 0x18))(), pCVar18 = pCStack_20c,
                 cVar3 == '\0')) {
                FUN_00435120(iVar5,pCStack_248);
                FUN_00435280(pCStack_248);
                FUN_00435630(pCStack_248);
                FUN_0043f740(*(undefined4 *)(iVar5 + 0x9c));
                pCVar18 = pCStack_20c;
                iVar25 = *(int *)((int)dStack_1e4._0_4_ + 8);
                iVar5 = -1;
                if ((iVar25 == 9) || (*(int *)((int)dStack_1e4._0_4_ + 0xc) != 9)) {
                  if (*(int *)((int)dStack_1e4._0_4_ + 0xc) == 10) {
                    iVar5 = 0x15;
                  }
                  else if (*(int *)((int)dStack_1e4._0_4_ + 0x28) < 0) {
                    if ((CCNode *)local_228 == (CCNode *)0x1) {
                      iVar5 = ((char)pCStack_1f0 != '\0') + 0x11;
                    }
                    else {
                      fVar38 = (float10)FUN_0044d5d0(pCStack_20c);
                      if ((float10)_DAT_00519ed8 <= fVar38) {
                        iVar5 = 0x10;
                      }
                      else {
                        iVar5 = 0xf;
                      }
                    }
                  }
                  else if ((*(int *)((int)dStack_1e4._0_4_ + 0x28) == 0) &&
                          (cVar3 = FUN_00429d90(), pCVar18 = pCStack_20c, cVar3 != '\0')) {
                    iVar5 = (-(uint)(iVar25 != 9) & 0xfffffffb) + 0x14;
                  }
                }
                else {
                  iVar5 = 0x13;
                }
                iVar5 = FUN_00449220(iVar5,0);
                if ((iVar5 != -1) && (pCVar18 != local_21c)) {
                  if ((*(int *)((int)dStack_1e4._0_4_ + 0x20) < 0) ||
                     (*(int *)((int)dStack_1e4._0_4_ + 0x24) < 0)) {
                    iStack_188 = *(int *)(pCVar18 + 0x48);
                    iStack_184 = *(int *)(pCVar18 + 0x4c);
                    FUN_004496e0(iVar5,&iStack_188,pCStack_248);
                  }
                  else if (((uint)(DAT_005a13c0 - (int)DAT_005a13bc >> 2) < 2) ||
                          (*(int *)((int)dStack_1e4._0_4_ + 0x28) == 0)) {
                    cVar3 = FUN_00429d90();
                    if ((cVar3 == '\0') || ((float)pCStack_1fc < 0.0)) {
                      puVar47 = &uStack_1d0;
                      uStack_1d0 = -NAN;
                      pCVar35 = pCStack_248;
                    }
                    else {
                      puVar47 = &uStack_198;
                      uStack_198._0_4_ = 0xffffffff;
                      uStack_198._4_4_ = 0xffffffff;
                      pCVar35 = pCStack_1fc;
                    }
                    FUN_00449820(pCVar18,iVar5,(int)dStack_1e4._0_4_ + 0x18,pCVar35,puVar47);
                  }
                  else {
                    FUN_0044af60(iVar5,(int)dStack_1e4._0_4_ + 0x18);
                  }
                }
                if (uStack_24c._3_1_ != '\0') {
                  FUN_00443700();
                  piVar24 = (int *)FUN_00443700();
                  uVar45 = 0;
                  pCVar35 = pCStack_248;
                  (**(code **)(*extraout_ECX + 0x10))(pCStack_248,0);
                  uVar44 = (**(code **)(*piVar24 + 0x44))();
                  FUN_00434ff0(uVar44,pCVar35,uVar45);
                }
                if (pCVar18 != local_21c) {
                  FUN_004345b0((CCNode *)local_228,local_200,pCStack_1f0,
                               *(undefined4 *)((int)dStack_1e4._0_4_ + 0x28),pCStack_248);
                }
                pCVar35 = local_204;
                cVar3 = (**(code **)((int)*(float *)local_204 + 0x18))();
                if (cVar3 != '\0') {
                  uVar44 = dStack_1e4._0_4_;
                  pCVar48 = pCStack_248;
                  (**(code **)((int)*(float *)pCVar35 + 8))(dStack_1e4._0_4_,pCStack_248);
                  FUN_0043f530(uVar44,pCVar48);
                }
                iVar25 = (int)dStack_1e4._0_4_;
                iVar5 = *(int *)((int)dStack_1e4._0_4_ + 0x28);
                piVar24 = (int *)((int)dStack_1e4._0_4_ + 0x28);
                if (iVar5 != 0) {
                  if ((*(int *)(pCVar18 + 0x1c) != 0) &&
                     (piVar37 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28), piVar37 != (int *)0x0))
                  {
                    if (iVar5 < 0) {
                      fVar39 = (float)pCStack_248 + (float)_DAT_0052c688;
                      pcVar41 = *(code **)(*piVar37 + 0x44);
                      if (pCVar18 == local_21c) {
                        fVar39 = fVar39 + (float)_DAT_0052c210;
                        local_240 = (double)CONCAT44(local_240._4_4_,fVar39);
                        (*pcVar41)(fVar39);
                        FUN_00482b30(fVar39);
                      }
                      else {
                        local_240 = (double)CONCAT44(local_240._4_4_,fVar39);
                        (*pcVar41)(fVar39);
                        FUN_00482b30(fVar39);
                        if (cStack_1f5 != '\0') {
                          piVar37 = (int *)FUN_00443700();
                          pfVar10 = (float *)(**(code **)(*extraout_ECX_00 + 0x44))();
                          local_240 = (double)*pfVar10;
                          pfVar10 = (float *)(**(code **)(*piVar37 + 0x44))();
                          uVar4 = (uint)(*pfVar10 < (float)local_240);
                          iVar5 = *(int *)(pCVar18 + 0x1c);
                          if (iVar5 == 0) {
                            piVar37 = (int *)0x0;
                            piVar34 = (int *)0x0;
                          }
                          else {
                            piVar37 = *(int **)(iVar5 + 0x28);
                            piVar34 = *(int **)(iVar5 + 0x28);
                          }
                          fVar39 = (float)pCStack_248 + (float)_DAT_0052c210;
                          local_240._0_4_ = (CCFiniteTimeAction *)fVar39;
                          iVar5 = (**(code **)(*piVar37 + 0x10))(fVar39,uVar4);
                          local_240 = (double)CONCAT44(local_240._4_4_,iVar5 + 10);
                          uVar44 = (**(code **)(*piVar34 + 0x44))();
                          FUN_00434ff0(uVar44,fVar39,uVar4);
                          goto LAB_0042f184;
                        }
                      }
                    }
                    else if (0 < iVar5) {
                      fVar39 = (float)local_230 + (float)_DAT_0052c2a8 + (float)_DAT_0052c688;
                      local_218 = (double)CONCAT44(local_218._4_4_,fVar39);
                      FUN_00434280(local_234,fVar39);
                      FUN_00431a00(local_234,pCStack_20c,(CCFiniteTimeAction *)local_218);
                      pCVar18 = pCStack_20c;
LAB_0042f184:
                      iVar25 = (int)dStack_1e4._0_4_;
                    }
                  }
                  local_204 = *(CCObject **)(iVar25 + 0x14);
                  if ((float)local_204 < 0.0) {
                    iVar5 = FUN_0044dbf0(pCVar18,0);
                    local_218 = (double)((float)iVar5 * *(float *)(iVar25 + 0x10) - (float)*piVar24)
                    ;
                    local_240._0_4_ = (CCFiniteTimeAction *)iVar5;
                    iVar5 = FUN_0044dbf0(pCVar18,0);
                    local_240 = (double)CONCAT44(local_240._4_4_,iVar5);
                    local_204 = (CCObject *)((float)local_218 / (float)iVar5);
                    local_204 = (CCObject *)cocos2d::clampf((float)local_204,0.0,1.0);
                  }
                  local_240 = (double)CONCAT44(local_240._4_4_,
                                               (float)pCStack_248 + (float)_DAT_0052c688);
                  FUN_00435070(local_234,local_204,iVar25,(float)pCStack_248 + (float)_DAT_0052c688)
                  ;
                  pCVar35 = local_21c;
                  if ((*piVar24 < 0) &&
                     (iVar5 = FUN_0043a940(*(int *)(pCVar18 + 0x28)), pCVar35 = local_21c,
                     (*(byte *)(iVar5 + 0x199) & 4) != 0)) {
                    FUN_00432490(local_234,pCVar18,pCStack_248);
                  }
                  cVar3 = FUN_00429d90();
                  if ((cVar3 != '\0') && (pCVar18 != pCVar35)) {
                    FUN_00434310(pCVar35,pCStack_248);
                  }
                  if ((*(int *)(iVar25 + 0xc) == 9) || (*(int *)(iVar25 + 0xc) == 10)) {
                    FUN_00484520(_DAT_00519e90,_DAT_0052c274,pCStack_248);
                  }
                }
              }
              else {
                FUN_004496e0(0x15,pCStack_1f4,pCStack_248);
                if (*(int *)(pCVar18 + 0x1c) == 0) {
                  piVar24 = (int *)0x0;
                }
                else {
                  piVar24 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
                }
                pCVar35 = pCStack_248;
                iVar5 = (**(code **)(*piVar24 + 0x10))(pCStack_248);
                pCVar18 = local_234;
                FUN_00434d60(local_234,iVar5 + 1,pCVar35);
                bVar43 = false;
                pcVar41 = FUN_00434c10;
                pCVar35 = pCStack_248;
                pCVar9 = cocos2d::CCScheduler::sharedScheduler();
                cocos2d::CCScheduler::scheduleSelector(pCVar9,pcVar41,pCVar18,(float)pCVar35,bVar43)
                ;
              }
            }
          }
        }
        local_244 = local_244 + 1;
      } while (local_244 <
               (CCObject *)(*(int *)(local_234 + 0x54) - *(int *)(local_234 + 0x50) >> 2));
    }
    iVar5 = 0;
    pCVar18 = local_234 + 0x84;
    do {
      FUN_00481dd0(DAT_0059edbc,*(undefined4 *)pCVar18,1,local_230);
      iVar5 = iVar5 + 1;
      pCVar18 = pCVar18 + 4;
    } while (iVar5 < 2);
    if (((char)pCStack_1f0 != '\0') && (uStack_22c._3_1_ == '\0')) {
      if (*(int *)(local_208 + 0x1c) < 1) {
LAB_0042f32b:
        uStack_22c = (int *)((uint)uStack_22c & 0xffffff);
      }
      else {
        cVar3 = FUN_00429d90();
        uStack_22c = (int *)CONCAT13(1,(undefined3)uStack_22c);
        if (cVar3 == '\0') goto LAB_0042f32b;
      }
      pCVar18 = local_21c;
      iVar5 = *(int *)(local_21c + 0x28);
      iVar25 = FUN_0043a940(iVar5);
      if ((*(float *)(*(int *)(iVar25 + 0x204) + 4) == 1.0) || ((char)local_200 != '\0')) {
        bVar43 = false;
      }
      else {
        bVar43 = true;
      }
      if ((uStack_22c._3_1_ != '\0') || (bVar43)) {
        iVar25 = *(int *)(pCVar18 + 0x1c);
        if (iVar25 == 0) {
          piVar24 = (int *)0x0;
        }
        else {
          piVar24 = *(int **)(iVar25 + 0x28);
        }
        iVar5 = FUN_0043a940(iVar5);
        uVar45 = 0x3f800000;
        uVar44 = 0;
        (**(code **)(*piVar24 + 0x44))(0,0x3f800000);
        FUN_00483570(iVar5 + 0x26c,uVar44,uVar45);
      }
      else {
        iVar25 = *(int *)(pCVar18 + 0x1c);
        if (iVar25 == 0) {
          piVar24 = (int *)0x0;
        }
        else {
          piVar24 = *(int **)(iVar25 + 0x28);
        }
        iVar5 = FUN_0043a940(iVar5);
        uVar45 = 0x3f800000;
        uVar44 = 0;
        (**(code **)(*piVar24 + 0x44))(0,0x3f800000);
        FUN_00483570(iVar5 + 0x250,uVar44,uVar45);
      }
    }
    if (aiStack_1ac[0] - (int)piStack_1b0 >> 2 != 0) {
      FUN_004339d0(local_234,pCStack_1f0,local_230);
    }
    piVar24 = piStack_1b0;
    pCVar18 = local_234;
    local_240 = (double)CONCAT44(local_240._4_4_,(float)local_230 + (float)_DAT_0052c2c0);
    FUN_00431950((float)local_230 + (float)_DAT_0052c2c0);
    local_c = 0xffffffff;
    param_1 = local_234;
    if (piVar24 != (int *)0x0) {
      operator_delete(piVar24);
      param_1 = pCVar18;
    }
    break;
  case 5:
    iVar5 = FUN_00456c30();
    if (iVar5 == 0) goto LAB_0042dc5c;
    param_1[0x18] = (CCObject)0x1;
    cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
    if (cVar3 == '\0') {
      local_240 = (double)CONCAT44(local_240._4_4_,*(int *)(pCVar18 + 0x18) + 0x10);
      uVar44 = cocos2d::CCPoint::CCPoint(aCStack_e4,0.0,0.0);
      (**(code **)(CCFiniteTimeAction *)local_240)(uVar44);
    }
    if (*(int *)(pCVar18 + 0x1c) == 0) {
      local_244 = (CCObject *)0x0;
    }
    else {
      local_244 = *(CCObject **)(*(int *)(pCVar18 + 0x1c) + 0x28);
    }
    fVar39 = *(float *)local_244;
    uVar44 = (**(code **)((int)*(float *)local_200 + 0x38))(auStack_124,param_1 + 0x2c,1);
    (**(code **)((int)fVar39 + 0x48))(uVar44);
    if (param_1[0xc4] == (CCObject)0x0) {
      uStack_1d0 = -NAN;
      FUN_00449820(pCVar18,0x16,param_1 + 0x2c,0,&uStack_1d0);
    }
    else {
      uStack_1d0 = -NAN;
      FUN_00449820(pCVar18,0x30,param_1 + 0x2c,0,&uStack_1d0);
    }
    pCStack_20c = _DAT_0052c680;
    iVar5 = FUN_00443710();
    if (iVar5 != 0) {
      iVar5 = FUN_00443710();
      if (*(int *)(iVar5 + 0x58) != 0) {
        piStack_1b0 = (int *)0x0;
        aiStack_1ac[0] = 0;
        aiStack_1ac[1] = 0;
        local_c = 3;
        FUN_00498590(*(int *)(iVar5 + 0x58),4);
        if (aiStack_1ac[0] - (int)piStack_1b0 >> 2 != 0) {
          pCStack_20c = *(CCObject **)(*piStack_1b0 + 4);
        }
        local_c = 0xffffffff;
        FUN_004790d0();
      }
    }
    FUN_004314a0();
    FUN_00435280(pCStack_20c);
    piStack_1b0 = (int *)0x0;
    aiStack_1ac[0] = 0;
    aiStack_1ac[1] = 0;
    local_c = 4;
    uVar4 = 0;
    local_228 = (double)((ulonglong)local_228._4_4_ << 0x20);
    if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 != 0) {
      do {
        pCVar28 = *(CCCallFuncND **)(*(int *)(param_1 + 0x50) + uVar4 * 4);
        local_200 = pCVar28;
        if (pCVar28 != (CCCallFuncND *)0x0) {
          FUN_00435120(pCVar28,pCStack_20c);
          FUN_00435280(pCStack_20c);
          local_240 = (double)CONCAT44(local_240._4_4_,pCVar28 + 4);
          pCVar18 = (CCObject *)FUN_00456c30();
          if (pCVar18 != (CCObject *)0x0) {
            if ((pCVar18 != local_21c) && (pCVar28[0x68] != (CCCallFuncND)0x0)) {
              FUN_004363f0();
              pCVar28 = local_200;
            }
            if ((4 < (uint)*(float *)(pCVar28 + 0x90)) &&
               ((**(uint **)(pCVar28 + 0x80) >> 1 & 1) != 0)) {
              uVar45 = 1;
              uVar44 = (**(code **)(*(int *)(pCVar18 + 0x18) + 8))(1);
              FUN_0043fae0(uVar44,uVar45);
            }
            if (*(float *)(pCVar28 + 0x28) != 0.0) {
              if (pCVar18 != local_21c) {
                if (*(float *)(pCVar28 + 8) == 1.26117e-44) {
                  iStack_170 = *(int *)(pCVar18 + 0x48);
                  iStack_16c = *(int *)(pCVar18 + 0x4c);
                  FUN_004496e0(0x18,&iStack_170,pCStack_20c);
                  FUN_00431e90(pCStack_20c);
                }
                else {
                  pCVar42 = pCVar28 + 0x20;
                  pCVar35 = pCStack_20c;
                  uVar44 = FUN_004492a0(0,pCVar28,1);
                  FUN_004496e0(uVar44,pCVar42,pCVar35);
                  FUN_00431a00(param_1,pCVar18,pCStack_20c);
                }
              }
              FUN_00434280(param_1,pCStack_20c);
              local_208 = *(CCObject **)(local_200 + 0x14);
              pCVar28 = local_200;
              if ((float)local_208 < 0.0) {
                iVar5 = FUN_0044dbf0(pCVar18,0);
                pCVar28 = local_200;
                uStack_1d0 = (double)((float)iVar5 * *(float *)(local_200 + 0x10) -
                                     (float)(int)*(float *)(local_200 + 0x28));
                local_240._0_4_ = (CCFiniteTimeAction *)iVar5;
                iVar5 = FUN_0044dbf0(pCVar18,0);
                local_240 = (double)CONCAT44(local_240._4_4_,iVar5);
                local_208 = (CCObject *)((float)uStack_1d0 / (float)iVar5);
                local_208 = (CCObject *)cocos2d::clampf((float)local_208,0.0,1.0);
              }
              FUN_00435070(param_1,local_208,pCVar28,pCStack_20c);
              local_244 = param_1 + 0x84;
              iVar5 = 0;
              do {
                FUN_00481dd0(DAT_0059edbc,*(float *)local_244,1,pCStack_20c);
                local_244 = local_244 + 4;
                iVar5 = iVar5 + 1;
              } while (iVar5 < 2);
              cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
              if (((cVar3 != '\0') && (*(float *)(local_200 + 0xc) != 1.26117e-44)) &&
                 (*(float *)(local_200 + 0xc) != 1.4013e-44)) {
                pCVar28 = local_200;
                pCVar35 = pCStack_20c;
                (**(code **)(*(int *)(pCVar18 + 0x18) + 8))(local_200,pCStack_20c);
                FUN_0043f530(pCVar28,pCVar35);
              }
            }
          }
        }
        uVar4 = (int)(CCNode *)local_228 + 1;
        local_228 = (double)CONCAT44(local_228._4_4_,uVar4);
      } while (uVar4 < (uint)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
    }
    if (aiStack_1ac[0] - (int)piStack_1b0 >> 2 != 0) {
      FUN_004339d0(param_1,0,pCStack_20c);
    }
    local_240 = (double)CONCAT44(local_240._4_4_,(float)pCStack_20c + (float)_DAT_0052c2c0);
    FUN_00431950((float)pCStack_20c + (float)_DAT_0052c2c0);
    local_c = 0xffffffff;
    FUN_004790d0();
    param_1 = local_234;
    break;
  case 6:
    pCVar18 = (CCObject *)FUN_00456c30();
    local_230 = pCVar18;
    if (pCVar18 == (CCObject *)0x0) goto LAB_0042dc5c;
    local_218 = (double)CONCAT44(local_218._4_4_,pCVar18 + 0x18);
    cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
    if ((cVar3 == '\0') || (pvVar11 = (void *)FUN_00456c30(), pvVar11 == (void *)0x0))
    goto LAB_0042dc5c;
    param_1[0x18] = (CCObject)0x1;
    FUN_0043a940(*(undefined4 *)((int)pvVar11 + 0x28));
    FUN_0044f5f0(pCVar18);
    if (*(int *)(pCVar18 + 0x1c) == 0) {
      piVar24 = (int *)0x0;
    }
    else {
      piVar24 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
    }
    pdVar12 = (double *)(**(code **)(*piVar24 + 0x44))();
    uStack_1d0 = *pdVar12;
    cVar3 = (**(code **)(*(int *)((int)pvVar11 + 0x18) + 0x18))();
    if (cVar3 == '\0') {
      (**(code **)(*(int *)((int)pvVar11 + 0x18) + 0x10))(&uStack_1d0);
    }
    if ((*(int *)((int)pvVar11 + 0x1c) == 0) ||
       (*(int *)(*(int *)((int)pvVar11 + 0x1c) + 0x28) == 0)) goto LAB_0042dc5c;
    if (*(int *)(local_230 + 0x1c) == 0) {
      local_244 = (CCObject *)0x0;
    }
    else {
      local_244 = *(CCObject **)(*(int *)(local_230 + 0x1c) + 0x28);
    }
    fVar39 = *(float *)local_244;
    uVar44 = (**(code **)((int)*(float *)local_204 + 0x38))(auStack_d4,param_1 + 0x3c,1);
    (**(code **)((int)fVar39 + 0x48))(uVar44);
    iVar5 = (**(code **)(*(int *)(CCNode *)local_228 + 8))();
    if (iVar5 != 0) {
      FUN_0043fae0(iVar5,1);
    }
    (**(code **)(**(int **)(param_1 + 0x14) + 0x20))(pvVar11);
    iVar5 = *(int *)((int)pvVar11 + 0x1c);
    if (*(int *)((int)pvVar11 + 0x30) == 10) {
      if (iVar5 == 0) {
        pCVar15 = (CCNode *)0x0;
      }
      else {
        pCVar15 = *(CCNode **)(iVar5 + 0x28);
      }
      cocos2d::CCNode::stopAllActions(pCVar15);
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        pCVar15 = (CCNode *)0x0;
      }
      else {
        pCVar15 = *(CCNode **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      cocos2d::CCNode::setScale(pCVar15,1.0);
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        pCVar18 = (CCObject *)0x0;
      }
      else {
        pCVar18 = *(CCObject **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      cocos2d::CCObject::retain(pCVar18);
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        pCVar15 = (CCNode *)0x0;
      }
      else {
        pCVar15 = *(CCNode **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      cocos2d::CCNode::removeFromParentAndCleanup(pCVar15,false);
      iVar5 = *(int *)(local_230 + 0x1c);
      if (iVar5 == 0) {
        piVar24 = (int *)0x0;
        local_244 = (CCObject *)0x0;
      }
      else {
        piVar24 = *(int **)(iVar5 + 0x28);
        local_244 = *(CCObject **)(iVar5 + 0x28);
      }
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        local_228._0_4_ = (CCNode *)0x0;
      }
      else {
        local_228._0_4_ = *(CCNode **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      fVar39 = *(float *)local_244;
      iVar5 = (**(code **)(*piVar24 + 0x10))();
      (**(code **)((int)fVar39 + 0xec))((CCNode *)local_228,iVar5 + 1000);
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        pCVar18 = (CCObject *)0x0;
      }
      else {
        pCVar18 = *(CCObject **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      cocos2d::CCObject::release(pCVar18);
      FUN_00443570(0xff);
      iVar5 = *(int *)((int)fStack_238 + 0x1c);
      uStack_24c = (int *)0x0;
      if (iVar5 == 0) {
        local_230 = (CCObject *)0x0;
        piVar24 = (int *)0x0;
      }
      else {
        local_230 = *(CCObject **)(iVar5 + 0x28);
        piVar24 = *(int **)(iVar5 + 0x28);
      }
      if (*(int *)((int)pvVar11 + 0x1c) != 0) {
        uStack_24c = *(int **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      iVar5 = *uStack_24c;
      local_204 = (CCObject *)(**(code **)(*piVar24 + 0x88))();
      iVar25 = (**(code **)(*(int *)local_230 + 0x88))();
      pCStack_248 = (CCObject *)((float)_DAT_0052c130 * *(float *)local_204);
      uVar44 = cocos2d::CCPoint::CCPoint
                         (aCStack_11c,(float)pCStack_248,
                          *(float *)(iVar25 + 4) * (float)_DAT_0052c130);
      (**(code **)(iVar5 + 0x48))(uVar44);
      cocos2d::CCCallFuncND::actionWithTarget
                ((CCObject *)DAT_0059edb8,(_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,pvVar11);
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        local_228 = (double)((ulonglong)local_228._4_4_ << 0x20);
      }
      else {
        local_228 = (double)CONCAT44(local_228._4_4_,
                                     *(undefined4 *)(*(int *)((int)pvVar11 + 0x1c) + 0x28));
      }
      cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f190);
      pCVar26 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0051f190,_DAT_0052c288);
      fVar39 = _DAT_0052c12c;
      pCVar27 = cocos2d::CCFadeOut::actionWithDuration(_DAT_0051f190);
      pCVar13 = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar27,fVar39);
      pCVar29 = cocos2d::CCSpawn::actionOneTwo
                          ((CCFiniteTimeAction *)pCVar13,(CCFiniteTimeAction *)pCVar26);
      pCVar20 = cocos2d::CCDelayTime::actionWithDuration(_DAT_00519e90);
      pCVar19 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar20,pCVar29);
      cocos2d::CCNode::runAction((CCNode *)local_228,(CCAction *)pCVar19);
    }
    else if ((iVar5 != 0) && (*(int *)(iVar5 + 0x28) != 0)) {
      if (*(int *)(local_230 + 0x1c) == 0) {
        piVar24 = (int *)0x0;
      }
      else {
        piVar24 = *(int **)(*(int *)(local_230 + 0x1c) + 0x28);
      }
      iVar5 = *(int *)((int)pvVar11 + 0x18);
      iVar25 = (**(code **)(*piVar24 + 0x10))();
      (**(code **)(iVar5 + 0x24))(iVar25 + 1);
      local_200 = cocos2d::CCCallFuncND::actionWithTarget
                            ((CCObject *)DAT_0059edb8,
                             (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,pvVar11);
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        pCVar15 = (CCNode *)0x0;
      }
      else {
        pCVar15 = *(CCNode **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      cocos2d::CCNode::setScale(pCVar15,1.0);
      iVar5 = *(int *)(local_234 + 0x1c);
      pCStack_248 = (CCObject *)0x0;
      if (iVar5 == 0) {
        uStack_22c = (int *)0x0;
        piVar24 = (int *)0x0;
      }
      else {
        uStack_22c = *(int **)(iVar5 + 0x28);
        piVar24 = *(int **)(iVar5 + 0x28);
      }
      if (*(int *)((int)pvVar11 + 0x1c) != 0) {
        pCStack_248 = *(CCObject **)(*(int *)((int)pvVar11 + 0x1c) + 0x28);
      }
      iVar5 = *(int *)pCStack_248;
      local_244 = (CCObject *)(**(code **)(*piVar24 + 0x44))();
      iVar25 = (**(code **)(*uStack_22c + 0x44))();
      uVar44 = cocos2d::CCPoint::CCPoint(aCStack_168,*(float *)local_244,*(float *)(iVar25 + 4));
      (**(code **)(iVar5 + 0x48))(uVar44);
      if (*(int *)((int)pvVar11 + 0x1c) == 0) {
        local_228 = (double)((ulonglong)local_228._4_4_ << 0x20);
      }
      else {
        local_228 = (double)CONCAT44(local_228._4_4_,
                                     *(undefined4 *)(*(int *)((int)pvVar11 + 0x1c) + 0x28));
      }
      cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f190);
      pCVar14 = cocos2d::CCFadeTo::actionWithDuration(_DAT_00519e40,'\0');
      pCVar26 = cocos2d::CCScaleTo::actionWithDuration(_DAT_00519e40,0.0);
      pCVar29 = cocos2d::CCSpawn::actionOneTwo
                          ((CCFiniteTimeAction *)pCVar26,(CCFiniteTimeAction *)pCVar14);
      pCVar20 = cocos2d::CCDelayTime::actionWithDuration(_DAT_00519ebc);
      pCVar26 = cocos2d::CCScaleTo::actionWithDuration(_DAT_00519e90,_DAT_0052c288);
      pCVar19 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar26,pCVar20,pCVar29);
      cocos2d::CCNode::runAction((CCNode *)local_228,(CCAction *)pCVar19);
      iVar5 = FUN_0043a940(*(undefined4 *)((int)pvVar11 + 0x28));
      if (*(int *)(iVar5 + 8) == 1) {
        iVar5 = *(int *)(local_230 + 0x1c);
        if (iVar5 == 0) {
          piVar24 = (int *)0x0;
          piVar37 = (int *)0x0;
        }
        else {
          piVar24 = *(int **)(iVar5 + 0x28);
          piVar37 = *(int **)(iVar5 + 0x28);
        }
        uVar44 = (**(code **)(*piVar24 + 0x10))();
        local_240 = (double)CONCAT44(local_240._4_4_,uVar44);
        uVar44 = (**(code **)(*piVar37 + 0x44))();
        FUN_00434ff0(uVar44,0,0);
      }
    }
    uVar44 = *(undefined4 *)((int)pvVar11 + 0x28);
    iVar5 = FUN_0043a940(uVar44);
    if ((*(int *)(iVar5 + 0x1fc) != 0) &&
       (iVar5 = FUN_0043a940(uVar44), *(int *)(*(int *)(iVar5 + 0x1fc) + 0x18) != -1)) {
      iVar5 = FUN_0043a940(uVar44);
      iVar5 = *(int *)(*(int *)(iVar5 + 0x1fc) + 0x18);
      (**(code **)(*(int *)(CCFiniteTimeAction *)local_218 + 8))();
      if (iVar5 != -1) {
        FUN_0043f420(1,_DAT_0051f190,0,1);
      }
    }
    FUN_00431950(_DAT_0052c430);
    uVar4 = 0;
    local_228 = (double)((ulonglong)local_228 & 0xffffffff00000000);
    if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 != 0) {
      do {
        iVar5 = *(int *)(*(int *)(param_1 + 0x50) + uVar4 * 4);
        cVar3 = (**(code **)(*(int *)(CCFiniteTimeAction *)local_218 + 0x18))();
        pCVar35 = local_230;
        pCVar18 = local_234;
        if ((cVar3 != '\0') && (0 < *(int *)(iVar5 + 0x28))) {
          FUN_00435070(local_234,*(undefined4 *)(iVar5 + 0x14),iVar5,_DAT_0051f190);
          FUN_00434280(pCVar18,_DAT_0051f190);
          fVar39 = _DAT_0051f190;
          if (*(int *)(iVar5 + 8) == 9) {
            iStack_180 = *(int *)(pCVar35 + 0x48);
            piVar24 = &iStack_180;
            iStack_17c = *(int *)(pCVar35 + 0x4c);
            uVar44 = 0x18;
          }
          else {
            piVar24 = (int *)(iVar5 + 0x20);
            uVar44 = FUN_004492a0(0,iVar5,1);
          }
          FUN_004496e0(uVar44,piVar24,fVar39);
          FUN_00431a00(local_234,pCVar35,_DAT_0052c1cc);
          param_1 = local_234;
          uVar4 = (uint)(CCNode *)local_228;
        }
        FUN_00435120(iVar5,0);
        uVar4 = uVar4 + 1;
        local_228 = (double)CONCAT44(local_228._4_4_,uVar4);
      } while (uVar4 < (uint)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
    }
    iVar5 = 0;
    pCVar18 = param_1 + 0x84;
    do {
      FUN_00481dd0(DAT_0059edbc,*(undefined4 *)pCVar18,1,_DAT_0052c1cc);
      iVar5 = iVar5 + 1;
      pCVar18 = pCVar18 + 4;
      param_1 = local_234;
    } while (iVar5 < 2);
    break;
  default:
    p_Var49 = endl_exref;
    pbVar31 = (basic_ostream<char,std::char_traits<char>_> *)
              FUN_004058f0(cout_exref,"  CandidateAction::processVisuals() -- action type ",iVar5,
                           " not yet handled",iVar5);
    pbVar32 = std::basic_ostream<char,std::char_traits<char>_>::operator<<(pbVar31,iVar5);
    pbVar31 = (basic_ostream<char,std::char_traits<char>_> *)FUN_004058f0(pbVar32);
    std::basic_ostream<char,std::char_traits<char>_>::operator<<(pbVar31,p_Var49);
    break;
  case 8:
    uVar4 = _DAT_005a3250 & 4;
    param_1[0x18] = (CCObject)0x1;
    if (uVar4 == 0) {
      _DAT_005a3250 = _DAT_005a3250 | 4;
      local_c = 5;
      FUN_00402aa0("typhoon");
      local_c = CONCAT31(local_c._1_3_,6);
      DAT_005a324c = (float)FUN_0043a9b0(local_8c);
      FUN_00402850();
      local_c = 0xffffffff;
    }
    uStack_22c = (int *)CONCAT13(*(float *)(pCVar18 + 0x28) == DAT_005a324c,(undefined3)uStack_22c);
    if ((_DAT_005a3250 & 8) == 0) {
      _DAT_005a3250 = _DAT_005a3250 | 8;
      local_c = 7;
      FUN_00402aa0("TrainHazard");
      local_c = CONCAT31(local_c._1_3_,8);
      DAT_005a3248 = (float)FUN_0043a9b0(local_54);
      FUN_00402850();
      local_c = 0xffffffff;
    }
    uStack_24c = (int *)CONCAT13(*(float *)(pCVar18 + 0x28) == DAT_005a3248,(undefined3)uStack_24c);
    if ((_DAT_005a3250 & 0x10) == 0) {
      _DAT_005a3250 = _DAT_005a3250 | 0x10;
      local_c = 9;
      FUN_00402aa0("dragon");
      local_c = CONCAT31(local_c._1_3_,10);
      DAT_005a3244 = (float)FUN_0043a9b0(local_a8);
      FUN_00402850();
      local_c = 0xffffffff;
    }
    local_1e5 = *(float *)(pCVar18 + 0x28) == DAT_005a3244;
    cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
    if (cVar3 == '\0') {
      local_240 = (double)CONCAT44(local_240._4_4_,*(int *)(pCVar18 + 0x18) + 0x10);
      uVar44 = cocos2d::CCPoint::CCPoint(aCStack_104,0.0,0.0);
      (**(code **)(CCFiniteTimeAction *)local_240)(uVar44);
    }
    if ((*(int *)(pCVar18 + 0x1c) != 0) &&
       (piVar24 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28), piVar24 != (int *)0x0)) {
      if (uStack_24c._3_1_ == '\0') {
        (**(code **)(*piVar24 + 0x78))(0);
        local_200 = (CCCallFuncND *)cocos2d::CCDelayTime::actionWithDuration(_DAT_0052c12c);
        local_244 = (CCObject *)
                    cocos2d::CCCallFuncND::actionWithTarget
                              ((CCObject *)DAT_0059edb8,
                               (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,pCVar18);
        cVar3 = (**(code **)(*DAT_0059edb8 + 0x38))();
        fVar39 = _DAT_00519ebc;
        if (cVar3 == '\0') {
          fVar39 = 0.0;
        }
        local_228 = (double)CONCAT44(local_228._4_4_,fVar39);
        pCVar20 = cocos2d::CCDelayTime::actionWithDuration(fVar39);
        if (*(int *)(pCVar18 + 0x1c) == 0) {
          pCVar15 = (CCNode *)0x0;
        }
        else {
          pCVar15 = *(CCNode **)(*(int *)(pCVar18 + 0x1c) + 0x28);
        }
        pCVar19 = cocos2d::CCSequence::actions
                            ((CCFiniteTimeAction *)pCStack_1fc,(CCFiniteTimeAction *)local_240,
                             pCVar20,0);
        cocos2d::CCNode::runAction(pCVar15,(CCAction *)pCVar19);
      }
      else {
        FUN_00435980(param_1);
      }
    }
    local_244 = (CCObject *)0x0;
    if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 != 0) {
      do {
        pCStack_1f0 = *(CCFiniteTimeAction **)(*(int *)(param_1 + 0x50) + (int)local_244 * 4);
        if ((((pCStack_1f0 != (CCFiniteTimeAction *)0x0) &&
             (pCVar18 = (CCObject *)FUN_00456c30(), pCVar18 != (CCObject *)0x0)) &&
            (local_21c != pCVar18)) &&
           (pCStack_1fc = (CCObject *)(**(code **)(*(int *)(pCVar18 + 0x18) + 8))(),
           pCVar19 = pCStack_1f0, pCStack_1fc != (CCObject *)0x0)) {
          pCStack_248 = (CCObject *)s_333_Civ_Dwarf_Effects_ArmorBuste_0051d360._0_4_;
          local_204 = (CCObject *)(pCStack_1f0 + 0x28);
          if (*(int *)(pCStack_1f0 + 0x28) < 1) {
            if (uStack_22c._3_1_ == '\0') {
              if (uStack_24c._3_1_ == '\0') {
                if (local_1e5 != '\0') {
                  pCStack_248 = (CCObject *)
                                ((float)_DAT_0052c340 -
                                ABS((float)(*(int *)(pCVar18 + 0x48) - *(int *)(param_1 + 0x3c))) *
                                (float)_DAT_0052c670);
                  local_240 = (double)CONCAT44(local_240._4_4_,pCStack_248);
                  if ((float)pCStack_248 < (float)_DAT_0052c180) {
                    pCStack_248 = (CCObject *)0x0;
                  }
                  fStack_19c = *(float *)(pCVar18 + 0x4c);
                  if (*(int *)(pCVar18 + 0x48) == *(int *)(param_1 + 0x3c)) goto LAB_004303a4;
                }
              }
              else {
                local_240 = (double)CONCAT44(local_240._4_4_,
                                             (float)(*(int *)(param_1 + 0x40) -
                                                    *(int *)(pCStack_1f0 + 0x1c)));
                pCStack_248 = (CCObject *)
                              ((float)(*(int *)(param_1 + 0x40) - *(int *)(pCStack_1f0 + 0x1c)) *
                               (float)_DAT_0052c3b8 + (float)_DAT_0052c2c0);
              }
            }
            else {
              fStack_19c = *(float *)(pCVar18 + 0x4c);
              local_240 = (double)CONCAT44(local_240._4_4_,
                                           ABS((float)(*(int *)(pCVar18 + 0x48) -
                                                      *(int *)(param_1 + 0x3c))));
              pCStack_248 = (CCObject *)
                            (ABS((float)(*(int *)(pCVar18 + 0x48) - *(int *)(param_1 + 0x3c))) *
                            (float)_DAT_0052c678);
LAB_004303a4:
              pCStack_248 = (CCObject *)((float)pCStack_248 + (float)_DAT_0052c5d0);
            }
          }
          else {
            pCStack_248 = (CCObject *)0x3f800000;
          }
          FUN_00435120(pCStack_1f0,pCStack_248);
          FUN_00435280(pCStack_248);
          pCVar36 = pCVar19 + 0x20;
          if ((*(int *)pCVar36 < 0) || (*(int *)(pCStack_1f0 + 0x24) < 0)) {
            *(int *)pCVar36 = *(int *)(pCVar18 + 0x48);
            *(int *)(pCVar19 + 0x24) = *(int *)(pCVar18 + 0x4c);
          }
          iVar5 = *(int *)(pCStack_1f0 + 0xc);
          local_240 = (double)CONCAT44(local_240._4_4_,iVar5);
          if ((iVar5 == 9) && (*(int *)(pCStack_1f0 + 8) != 9)) {
            FUN_004496e0(0x13,pCVar36,pCStack_248);
          }
          else if (iVar5 == 10) {
            if (uStack_24c._3_1_ == '\0') {
              FUN_004496e0(0x15,pCVar36,pCStack_248);
              if (*(int *)(pCVar18 + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
              }
              pCVar35 = pCStack_248;
              iVar5 = (**(code **)(*piVar24 + 0x10))(pCStack_248);
              FUN_00434d60(param_1,iVar5 + 1,pCVar35);
              param_1 = local_234;
            }
            else {
              pCVar15 = (CCNode *)FUN_00443750();
              if (pCVar15 != (CCNode *)0x0) {
                cocos2d::CCNode::stopAllActions(pCVar15);
                uVar44 = 0;
                pCVar22 = (CCPoint *)cocos2d::CCPoint::CCPoint(aCStack_dc,0.0,_DAT_0052c66c);
                pCVar16 = cocos2d::CCMoveBy::actionWithDuration(1.0,pCVar22);
                pCVar20 = cocos2d::CCDelayTime::actionWithDuration((float)pCStack_248);
                pCVar19 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar20,pCVar16,uVar44)
                ;
                cocos2d::CCNode::runAction(pCVar15,(CCAction *)pCVar19);
              }
            }
          }
          else if (iVar5 == 1) {
            cVar3 = (**(code **)(*DAT_0059edb8 + 0x38))();
            if (cVar3 == '\0') {
              uVar44 = 1;
              pCVar19 = pCVar36;
              (**(code **)(**(int **)(pCVar18 + 0x44) + 0x38))(&uStack_190,pCVar36,1);
              if (*(int *)(pCVar18 + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
              }
              (**(code **)(*piVar24 + 0x48))(&fStack_19c);
              FUN_004496e0(0x18,pCVar36,0);
              FUN_00431e90(0);
              piVar24 = (int *)FUN_00443700();
              if (*(int *)(pCVar18 + 0x1c) == 0) {
                piVar37 = (int *)0x0;
              }
              else {
                piVar37 = *(int **)(*(int *)(pCVar18 + 0x1c) + 0x28);
              }
              (**(code **)(*piVar24 + 0x10))(0,0);
              uVar45 = (**(code **)(*piVar37 + 0x44))();
              FUN_00434ff0(uVar45,pCVar19,uVar44);
            }
            else {
              FUN_004496e0(0x15,pCVar36,0);
            }
          }
          else {
            fVar39 = *(float *)local_204;
            if ((int)fVar39 < 0) {
              puVar47 = &uStack_1d0;
              uStack_1d0 = -NAN;
              pCVar19 = pCStack_1f0 + 0x18;
LAB_00430688:
              uVar44 = 0xf;
LAB_0043068a:
              FUN_00449820(pCVar18,uVar44,pCVar19,pCStack_248,puVar47);
            }
            else if ((int)fVar39 < 1) {
              if (fVar39 == 0.0) {
                local_228 = (double)CONCAT44(local_228._4_4_,pCStack_1f0 + 0x18);
                cVar3 = FUN_00429d90();
                if (cVar3 != '\0') {
                  pCVar19 = (CCFiniteTimeAction *)(CCNode *)local_228;
                  if ((CCFiniteTimeAction *)local_240 != (CCFiniteTimeAction *)0x9) {
                    uStack_1bc._0_4_ = 0xffffffff;
                    uStack_1bc._4_4_ = -1;
                    puVar47 = &uStack_1bc;
                    goto LAB_00430688;
                  }
                  puVar47 = &uStack_198;
                  uStack_198._0_4_ = 0xffffffff;
                  uStack_198._4_4_ = 0xffffffff;
                  uVar44 = 0x14;
                  goto LAB_0043068a;
                }
              }
            }
            else if (*(int *)(pCStack_1f0 + 8) == 9) {
              FUN_004496e0(0x18,pCVar36,pCStack_248);
            }
            else {
              pCVar35 = pCStack_248;
              uVar44 = FUN_004492a0(0,pCStack_1f0,1);
              FUN_004496e0(uVar44,pCVar36,pCVar35);
            }
          }
          FUN_00434280(param_1,pCStack_248);
          pCVar19 = pCStack_1f0;
          if (*(float *)local_204 != 0.0) {
            local_208 = *(CCObject **)(pCStack_1f0 + 0x14);
            if ((float)local_208 < 0.0) {
              iVar5 = FUN_0044dbf0(pCVar18,0);
              local_228 = (double)((float)iVar5 * *(float *)(pCVar19 + 0x10) -
                                  (float)(int)*(float *)local_204);
              local_240._0_4_ = (CCFiniteTimeAction *)iVar5;
              iVar5 = FUN_0044dbf0(pCVar18,0);
              local_240 = (double)CONCAT44(local_240._4_4_,iVar5);
              local_208 = (CCObject *)((float)local_228 / (float)iVar5);
              local_208 = (CCObject *)cocos2d::clampf((float)local_208,0.0,1.0);
            }
            FUN_00435070(param_1,local_208,pCStack_1f0,pCStack_248);
          }
          pCVar19 = pCStack_1f0;
          if (((int)*(float *)local_204 < 0) &&
             (iVar5 = FUN_0043a940(*(int *)(pCVar18 + 0x28)), (*(byte *)(iVar5 + 0x199) & 4) != 0))
          {
            FUN_00432490(param_1,pCVar18,pCStack_248);
          }
          if (((-1 < *(int *)(pCVar19 + 0x94)) &&
              (iVar5 = FUN_0043a940(*(int *)(pCVar19 + 0x94)), iVar5 != 0)) &&
             (*(int *)(iVar5 + 8) == 1)) {
            uVar45 = 0;
            pCVar18 = pCStack_248;
            uVar44 = (**(code **)(**(int **)(pCStack_1fc + 0x28) + 0x44))(pCStack_248,0);
            FUN_00434ff0(uVar44,pCVar18,uVar45);
          }
          FUN_0043f530(pCVar19,pCStack_248);
          if ((*(int *)(pCVar19 + 8) != 9) &&
             ((*(int *)(pCVar19 + 0xc) == 9 || (*(int *)(pCVar19 + 0xc) == 10)))) {
            FUN_00484520(_DAT_00519e90,_DAT_0052c274,pCStack_248);
          }
        }
        local_244 = local_244 + 1;
      } while (local_244 < (CCObject *)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
    }
    if (uStack_22c._3_1_ != '\0') {
      FUN_00433980();
    }
    piVar24 = (int *)FUN_00457680();
    if (piVar24 != (int *)0x0) {
      (**(code **)(*piVar24 + 0x38))(&uStack_1d0,param_1 + 0x3c,1);
      uStack_24c = (int *)FUN_00434c90(1000);
      local_234 = (CCObject *)((uint)local_234 & 0xffffff00);
      (**(code **)(**(int **)(*(int *)(param_1 + 0x14) + 0x9c) + 0x54))(param_1 + 0x3c);
      iVar5 = FUN_00456c30();
      if (((iVar5 != 0) && (cVar3 = FUN_0044eae0(), cVar3 != '\0')) &&
         (iVar5 = FUN_0043a940(*(int *)(local_21c + 0x28)), (*(byte *)(iVar5 + 0x19c) & 0x20) != 0))
      {
        local_228 = (double)CONCAT71(local_228._1_7_,1);
      }
      pCVar18 = local_21c;
      iVar5 = *(int *)(local_21c + 0x28);
      iVar25 = FUN_0043a940(iVar5);
      if (*(int *)(iVar25 + 0xfc) != 0) {
        iVar25 = FUN_0043a940(iVar5);
        if ((*(byte *)(iVar25 + 0x19e) & 4) == 0) {
LAB_004308de:
          pCStack_1fc = (CCObject *)((uint)pCStack_1fc & 0xffffff00);
        }
        else {
          pCStack_1fc = (CCObject *)CONCAT31(pCStack_1fc._1_3_,1);
          if (*(int *)(pCVar18 + 0x2c) != 1) goto LAB_004308de;
        }
        iVar5 = FUN_0043a940(iVar5);
        puVar17 = (undefined4 *)(iVar5 + 0xec);
        if (0xf < *(uint *)(iVar5 + 0x100)) {
          puVar17 = (undefined4 *)*puVar17;
        }
        FUN_00402aa0(puVar17);
        local_c = 0xb;
        FUN_0043cea0();
        iVar5 = FUN_0043d0b0();
        local_c = 0xffffffff;
        FUN_00402850();
        if (iVar5 != 0) {
          uVar44 = FUN_00450d90();
          FUN_0043c6d0(iVar5,&uStack_1d0,0,0,pCStack_1fc,(CCNode *)local_228,uVar44);
        }
      }
      FUN_0043a940(*(int *)(local_21c + 0x28));
      FUN_004aaf20(&local_240,0);
    }
    FUN_00431950(0x3f800000);
    iVar5 = 0;
    pCVar18 = local_234 + 0x84;
    do {
      FUN_00481dd0(DAT_0059edbc,*(undefined4 *)pCVar18,1,
                   s_333_Civ_Dwarf_Effects_ArmorBuste_0051d360._0_4_);
      iVar5 = iVar5 + 1;
      pCVar18 = pCVar18 + 4;
      param_1 = local_234;
    } while (iVar5 < 2);
    break;
  case 9:
    param_1[0x18] = (CCObject)0x1;
    cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
    if (cVar3 == '\0') {
      local_240 = (double)CONCAT44(local_240._4_4_,*(int *)(pCVar18 + 0x18) + 0x10);
      uVar44 = cocos2d::CCPoint::CCPoint(aCStack_15c,0.0,0.0);
      (**(code **)(CCFiniteTimeAction *)local_240)(uVar44);
    }
    local_1b4 = (CCObject *)FUN_00456c30();
    if (local_1b4 == (CCObject *)0x0) goto LAB_0042dc5c;
    local_230 = _DAT_0052c680;
    iVar5 = FUN_00443710();
    if (iVar5 != 0) {
      iVar5 = FUN_00443710();
      if (*(int *)(iVar5 + 0x58) != 0) {
        piStack_1b0 = (int *)0x0;
        aiStack_1ac[0] = 0;
        aiStack_1ac[1] = 0;
        local_c = 0xc;
        FUN_00498590(*(int *)(iVar5 + 0x58),4);
        if (aiStack_1ac[0] - (int)piStack_1b0 >> 2 != 0) {
          local_230 = *(CCObject **)(*piStack_1b0 + 4);
        }
        local_c = 0xffffffff;
        FUN_004790d0();
        pCVar18 = local_21c;
      }
    }
    iVar5 = FUN_0043a940(*(int *)(pCVar18 + 0x28));
    if (*(char *)(*(int *)(iVar5 + 0x200) + 0x2c) == '\0') {
      uStack_1d0 = -NAN;
      FUN_00449820(pCVar18,0x16,param_1 + 0x3c,0,&uStack_1d0);
    }
    else {
      uVar4 = 0;
      local_218 = (double)((ulonglong)local_218 & 0xffffffff00000000);
      if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 != 0) {
        do {
          local_208 = *(CCObject **)(*(int *)(param_1 + 0x50) + uVar4 * 4);
          if ((((local_208 != (CCObject *)0x0) &&
               (pCVar18 = (CCObject *)FUN_00456c30(), local_244 = pCVar18,
               pCVar18 != (CCObject *)0x0)) && (*(float *)(pCVar18 + 0x1c) != 0.0)) &&
             (*(int *)((int)*(float *)(pCVar18 + 0x1c) + 0x28) != 0)) {
            pCVar35 = local_208 + 0x20;
            uVar44 = (**(code **)((int)*(float *)local_200 + 0xa8))(pCVar35);
            local_200 = (CCCallFuncND *)(pCVar18 + 0x18);
            (**(code **)((int)*(float *)(pCVar18 + 0x18) + 0x24))(uVar44);
            (**(code **)(*(int *)pCStack_20c + 0x38))(auStack_1f8,pCVar35,1);
            if (*(int *)(local_21c + 4) == *(int *)(param_1 + 0x1c)) {
              if (*(float *)(pCVar18 + 0x1c) == 0.0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)((int)*(float *)(pCVar18 + 0x1c) + 0x28);
              }
              (**(code **)(*piVar24 + 0x44))(0x3f800000,0x3f800000);
              uVar44 = FUN_0048a440();
              local_240 = (double)CONCAT44(uVar44,(CCFiniteTimeAction *)local_240);
              pCVar19 = (CCFiniteTimeAction *)FUN_0048a440(0x3f800000,0x3f800000);
              pCStack_1ec = cocos2d::CCCallFuncND::actionWithTarget
                                      ((CCObject *)DAT_0059edb8,
                                       (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,unaff_EDI);
              uVar45 = 0;
              fVar39 = _DAT_00519e40;
              uVar44 = FUN_00449220(0,0);
              pCStack_1f0 = (CCFiniteTimeAction *)
                            FUN_00497870(0x16,0,0,_DAT_0052c158,uVar44,uVar45,fVar39);
              cocos2d::CCFadeIn::actionWithDuration(_DAT_0052c284);
              cocos2d::CCMoveTo::actionWithDuration(_DAT_0052c284,(CCPoint *)&local_204);
              pCVar20 = cocos2d::CCDelayTime::actionWithDuration((float)_DAT_0051f070);
              pCVar21 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0052c668);
              pCVar30 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar21,pCVar19);
              pCVar29 = cocos2d::CCSpawn::actionOneTwo
                                  ((CCFiniteTimeAction *)pCVar30,(CCFiniteTimeAction *)pCVar20);
              pCVar22 = (CCPoint *)
                        cocos2d::CCPoint::CCPoint(aCStack_160,_DAT_0052c640,_DAT_0052c640);
              pCVar23 = cocos2d::CCMoveTo::actionWithDuration(_DAT_0052c284,pCVar22);
              pCVar27 = cocos2d::CCFadeOut::actionWithDuration(_DAT_00519e90);
              pCVar19 = cocos2d::CCSequence::actions(local_240._4_4_,pCVar27,pCVar23,pCVar29);
              pCVar20 = cocos2d::CCDelayTime::actionWithDuration((float)local_244);
              pCVar30 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar20,pCVar19);
              iVar5 = FUN_00443710();
              if (iVar5 != 0) {
                if (*(int *)((int)unaff_EDI + 0x1c) == 0) {
                  local_240 = (double)((ulonglong)local_240 & 0xffffffff);
                }
                else {
                  local_240 = (double)CONCAT44(*(undefined4 *)
                                                (*(int *)((int)unaff_EDI + 0x1c) + 0x28),
                                               (CCFiniteTimeAction *)local_240);
                }
                uVar44 = 0;
                pCVar28 = pCStack_1ec;
                pCVar20 = cocos2d::CCDelayTime::actionWithDuration((float)_DAT_0051f070);
                pCVar29 = cocos2d::CCSpawn::actionOneTwo(pCStack_1f0,(CCFiniteTimeAction *)pCVar30);
                pCVar26 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c1c8,1.0);
                pCVar19 = cocos2d::CCSequence::actions
                                    ((CCFiniteTimeAction *)pCVar26,pCVar29,pCVar20,pCVar28,uVar44);
                cocos2d::CCNode::runAction((CCNode *)local_240._4_4_,(CCAction *)pCVar19);
              }
              uVar44 = 1;
              (**(code **)(*(int *)(CCFiniteTimeAction *)local_218 + 0x38))
                        (auStack_1f8,local_21c + 0x18,1);
              local_200 = (CCCallFuncND *)((float)local_200 - (float)_DAT_0052c268);
              if (*(int *)((int)unaff_EDI + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)((int)unaff_EDI + 0x1c) + 0x28);
              }
              fVar39 = unaff_EBX;
              uVar45 = (**(code **)(*piVar24 + 0x10))(unaff_EBX);
              FUN_00432250(&local_204,uVar45,fVar39);
              piVar24 = (int *)cocos2d::CCPoint::CCPoint
                                         (aCStack_15c,(float)piStack_210,
                                          (float)pCStack_20c - (float)_DAT_0052c268);
              local_204 = (CCObject *)*piVar24;
              local_200 = (CCCallFuncND *)piVar24[1];
              if (*(int *)((int)unaff_EDI + 0x1c) == 0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)(*(int *)((int)unaff_EDI + 0x1c) + 0x28);
              }
              uVar45 = (**(code **)(*piVar24 + 0x10))
                                 (unaff_EBX + (float)_DAT_0052c540 + (float)_DAT_0052c130);
              FUN_00432250(auStack_1f8,uVar45,uVar44);
              param_1 = pCStack_248;
            }
            else if (*(int *)(local_21c + 4) == *(int *)(param_1 + 0x44)) {
              if (*(float *)(pCVar18 + 0x1c) == 0.0) {
                local_240 = (double)((ulonglong)local_240 & 0xffffffff);
              }
              else {
                local_240 = (double)CONCAT44(*(undefined4 *)((int)*(float *)(pCVar18 + 0x1c) + 0x28)
                                             ,(CCFiniteTimeAction *)local_240);
              }
              dStack_1e4 = (double)((float)local_244 + (float)_DAT_0052c540);
              cocos2d::CCFadeIn::actionWithDuration(_DAT_0052c284);
              cocos2d::CCMoveTo::actionWithDuration(_DAT_0052c284,(CCPoint *)&local_204);
              pCVar20 = cocos2d::CCDelayTime::actionWithDuration(_DAT_00519e90);
              pCVar22 = (CCPoint *)
                        cocos2d::CCPoint::CCPoint(aCStack_140,_DAT_0052c640,_DAT_0052c640);
              pCVar23 = cocos2d::CCMoveTo::actionWithDuration(_DAT_0052c284,pCVar22);
              pCVar27 = cocos2d::CCFadeOut::actionWithDuration(_DAT_0052c284);
              pCVar21 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f190);
              pCVar19 = cocos2d::CCSequence::actions
                                  ((CCFiniteTimeAction *)pCVar21,pCVar27,pCVar23,pCVar20);
              pCVar20 = cocos2d::CCDelayTime::actionWithDuration((float)dStack_1e4);
              pCVar30 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar20,pCVar19);
              cocos2d::CCNode::runAction((CCNode *)local_240._4_4_,(CCAction *)pCVar30);
              cocos2d::CCPoint::CCPoint
                        ((CCPoint *)aiStack_1ac,(float)local_204,
                         (float)local_200 - (float)_DAT_0052c268);
              if (*(float *)(pCVar18 + 0x1c) == 0.0) {
                piVar24 = (int *)0x0;
              }
              else {
                piVar24 = *(int **)((int)*(float *)(pCVar18 + 0x1c) + 0x28);
              }
              fVar39 = (float)((float10)dStack_1e4 + (float10)_DAT_0052c130);
              uVar44 = (**(code **)(*piVar24 + 0x10))(fVar39);
              FUN_00432250(aiStack_1ac,uVar44,fVar39);
            }
            cVar3 = (**(code **)(*piStack_210 + 0x18))();
            if (cVar3 != '\0') {
              fVar39 = (float)local_230 + (float)_DAT_0052c540 + (float)_DAT_0052c130;
              local_240 = (double)CONCAT44(local_240._4_4_,fVar39);
              pCVar18 = local_208;
              (**(code **)(*(int *)pCStack_1fc + 8))(local_208,fVar39);
              FUN_0043f530(pCVar18,fVar39);
            }
          }
          uVar4 = (int)(CCFiniteTimeAction *)local_218 + 1;
          local_218 = (double)CONCAT44(local_218._4_4_,uVar4);
        } while (uVar4 < (uint)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
      }
    }
    piVar24 = *(int **)(local_1b4 + 0x50);
    if (piVar24 == (int *)0x0) goto LAB_0042dc5c;
    local_244 = (CCObject *)0x0;
    iVar5 = (**(code **)(*piVar24 + 0x48))();
    if (iVar5 < 1) {
LAB_00431119:
      FUN_00431950(_DAT_0051f190);
      param_1 = local_234;
    }
    else {
      do {
        iVar5 = (**(code **)(*piVar24 + 0x4c))(local_244);
        if ((iVar5 != 0) && (*(int *)(iVar5 + 0x58) == *(int *)(param_1 + 0x1c))) {
          iVar25 = (**(code **)(*(int *)(uStack_1bc._4_4_ + 0x18) + 8))();
          if (iVar25 != 0) {
            FUN_0043fae0(iVar25,0);
          }
          (**(code **)(**(int **)(param_1 + 0x14) + 0x20))(iVar5);
          goto LAB_00431119;
        }
        pCVar18 = pCStack_248 + 1;
        pCStack_248 = pCVar18;
        iVar5 = (**(code **)(*piVar24 + 0x48))();
      } while ((int)pCVar18 < iVar5);
      FUN_00431950(_DAT_0051f190);
      param_1 = local_234;
    }
    break;
  case 10:
    param_1[0x18] = (CCObject)0x1;
    FUN_004aae40(&local_240,0);
    cVar3 = (**(code **)(*DAT_0059edb8 + 0x38))();
    if (cVar3 == '\0') {
      cVar3 = (**(code **)(*(int *)(pCVar18 + 0x18) + 0x18))();
      if (cVar3 == '\0') {
        uStack_178 = 0;
        uStack_174 = 0;
        local_240 = (double)CONCAT44(local_240._4_4_,*(int *)(pCVar18 + 0x18) + 0x10);
        uVar44 = (**(code **)((int)*(float *)local_204 + 0x38))(aCStack_11c,&uStack_178,1);
        (*(code *)*uStack_24c)(uVar44);
        (**(code **)(*(int *)(pCVar18 + 0x18) + 0x24))(1000);
      }
      if ((*(int *)(pCVar18 + 0x1c) == 0) ||
         (pCVar15 = *(CCNode **)(*(int *)(pCVar18 + 0x1c) + 0x28), pCVar15 == (CCNode *)0x0)) {
        (**(code **)(**(int **)(param_1 + 0x14) + 0x10))(0,pCVar18);
      }
      else {
        pCVar26 = cocos2d::CCScaleTo::actionWithDuration(_DAT_00519ebc,0.0);
        local_228 = (double)CONCAT44(local_228._4_4_,pCVar26);
        pCVar27 = cocos2d::CCFadeOut::actionWithDuration(_DAT_00519ebc);
        local_240 = (double)CONCAT44(local_240._4_4_,pCVar27);
        pCVar28 = cocos2d::CCCallFuncND::actionWithTarget
                            ((CCObject *)DAT_0059edb8,
                             (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,pCVar18);
        pCVar29 = cocos2d::CCSpawn::actionOneTwo
                            ((CCFiniteTimeAction *)(CCNode *)local_228,
                             (CCFiniteTimeAction *)local_240);
        pCVar30 = cocos2d::CCSequence::actionOneTwo
                            ((CCFiniteTimeAction *)pCVar29,(CCFiniteTimeAction *)pCVar28);
        cocos2d::CCNode::runAction(pCVar15,(CCAction *)pCVar30);
      }
    }
    else {
      pfVar10 = &fStack_19c;
      this = cocos2d::CCDirector::sharedDirector();
      cocos2d::CCDirector::getWinSize(this);
      cocos2d::CCCallFuncND::actionWithTarget
                ((CCObject *)DAT_0059edb8,(_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,pCVar18);
      uVar44 = FUN_004d27f0("Swapped an item",pfVar10);
      FUN_00402aa0(uVar44);
      local_c = 0xd;
      uVar45 = 0;
      fVar39 = (float)_DAT_0052c130 * fStack_1a0;
      local_240 = (double)CONCAT44(local_240._4_4_,fVar39);
      uVar44 = _DAT_0051f768;
      cocos2d::CCPoint::CCPoint(aCStack_10c,fVar39,fStack_19c * (float)_DAT_0052c130);
      FUN_00483570(auStack_38,uVar45,uVar44);
      local_c = 0xffffffff;
      FUN_00402850();
    }
  }
  uVar4 = 0;
  local_228 = (double)((ulonglong)local_228 & 0xffffffff00000000);
  if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 != 0) {
    do {
      iVar5 = *(int *)(*(int *)(param_1 + 0x50) + uVar4 * 4);
      if (iVar5 != 0) {
        iVar25 = *(int *)(iVar5 + 4);
        iVar6 = *(int *)(param_1 + 0x14);
        if (((-1 < iVar25) && (iVar25 < *(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2)) &&
           (iVar25 = *(int *)(*(int *)(iVar6 + 0x40) + iVar25 * 4), iVar25 != 0)) {
          if (*(char *)(iVar5 + 0xa1) != '\0') {
            uVar44 = 1;
            (**(code **)(*(int *)(iVar25 + 0x18) + 8))(1);
            FUN_00440630(uVar44);
          }
          if (*(char *)(iVar5 + 0xa0) != '\0') {
            uVar44 = *(undefined4 *)(iVar5 + 0xa8);
            uVar45 = 1;
            (**(code **)(*(int *)(iVar25 + 0x18) + 8))(uVar44,1);
            FUN_00440220(uVar44,uVar45);
            param_1 = local_234;
          }
        }
      }
      uVar4 = (int)(CCNode *)local_228 + 1;
      local_228 = (double)CONCAT44(local_228._4_4_,uVar4);
    } while (uVar4 < (uint)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
  }
  if (*(CCObject **)(*(int *)(param_1 + 0x14) + 100) == param_1) {
    *(undefined4 *)(*(int *)(param_1 + 0x14) + 100) = 0;
  }
  FUN_004353a0(param_1);
LAB_0042dc5c:
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)&uStack_24c);
  return;
}



// ==== 00440e20  role=Defense+Resist+DamageType  FUN_00440e20 ====

/* WARNING: Heritage AFTER dead removal. Example location: s0xfffffd50 : 0x004428ac */
/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */
/* WARNING: Restarted to delay deadcode elimination for space: stack */
/* WARNING: Exceeded maximum restarts with more pending */

void __thiscall FUN_00440e20(int param_1,int *param_2)

{
  char cVar1;
  CCProgressTimer CVar2;
  undefined1 uVar3;
  float *pfVar4;
  int iVar5;
  char *pcVar6;
  CCSprite *pCVar7;
  CCSize *pCVar8;
  CCLabelTTF *pCVar9;
  undefined4 uVar10;
  CCProgressTimer *pCVar11;
  undefined4 *puVar12;
  CCSprite *pCVar13;
  int *piVar14;
  int iVar15;
  CCLabelTTF *pCVar16;
  float fVar17;
  int *piVar18;
  CCLabelTTF *pCVar19;
  undefined4 *puVar20;
  int iVar21;
  code *pcVar22;
  int *****pppppiVar23;
  undefined4 ***pppuVar24;
  CCProgressTimer **ppCVar25;
  undefined1 *puVar26;
  CCProgressTimer *pCVar27;
  code *pcVar28;
  int *unaff_FS_OFFSET;
  float10 fVar29;
  undefined4 uStack_2f8;
  CCSprite *pCStack_2f4;
  double dVar30;
  undefined4 ****ppppuVar31;
  float fVar32;
  DropShadowInfo *pDVar33;
  int iStack_278;
  undefined4 *puStack_274;
  undefined4 *puStack_270;
  int iStack_26c;
  uint uStack_268;
  undefined4 *puStack_264;
  undefined4 *puVar34;
  uint uStack_234;
  undefined4 *puVar35;
  float fStack_210;
  CCLabelTTF *pCStack_20c;
  CCSprite *pCStack_208;
  undefined4 *puVar36;
  float fVar37;
  undefined1 *puVar38;
  uint uVar39;
  int *piVar40;
  CCTextAlignment CVar41;
  void *pvVar42;
  OutlineFillInfo *pOVar43;
  uint uVar44;
  OutlineFillInfo *pOVar45;
  double dStack_188;
  float fStack_184;
  CCProgressTimer *pCStack_174;
  CCProgressTimer *pCStack_170;
  CCProgressTimer *pCStack_16c;
  CCLabelTTF *pCStack_168;
  CCPoint aCStack_164 [4];
  float fStack_160;
  int local_15c;
  int *piStack_158;
  DropShadowInfo aDStack_154 [4];
  int iStack_150;
  void *apvStack_14c [2];
  CCSprite *pCStack_144;
  undefined4 uStack_140;
  float fStack_13c;
  uint local_138;
  float fStack_134;
  float fStack_130;
  float fStack_12c;
  CCPoint aCStack_128 [4];
  undefined4 uStack_124;
  undefined8 uStack_120;
  double dStack_118;
  undefined4 uStack_10c;
  CCPoint aCStack_108 [4];
  void *pvStack_104;
  void *pvStack_100;
  DropShadowInfo aDStack_fc [8];
  undefined4 uStack_f4;
  uint uStack_f0;
  uint uStack_ec;
  int iStack_e8;
  undefined **ppuStack_e4;
  basic_ostream<char,std::char_traits<char>_> abStack_e0 [4];
  undefined4 *puStack_dc;
  undefined1 uStack_d8;
  undefined1 uStack_d4;
  undefined4 uStack_a8;
  uint uStack_a4;
  void *pvStack_a0;
  void *pvStack_9c;
  basic_ios<char,std::char_traits<char>_> abStack_98 [12];
  uint uStack_8c;
  void *pvStack_88;
  void *pvStack_84;
  void *pvStack_78;
  uint uStack_74;
  uint uStack_70;
  uint uStack_64;
  undefined1 uStack_5c;
  undefined1 uStack_58;
  DropShadowInfo aDStack_4c [4];
  undefined4 uStack_48;
  uint local_1c;
  int local_14;
  undefined1 *puStack_10;
  undefined4 uStack_c;
  
  uStack_c = 0xffffffff;
  puStack_10 = &LAB_004ff51e;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)&pCStack_174;
  fStack_184 = (float)(DAT_00590580 ^ (uint)&stack0xfffffe80);
  *unaff_FS_OFFSET = (int)&local_14;
  uStack_120 = (double)CONCAT44(uStack_120._4_4_,(uint)uStack_120);
  if ((*(int *)(param_1 + -0x14) == 0) ||
     (local_15c = *(int *)(param_1 + -0x14) + -0x18,
     uStack_120 = (double)CONCAT44(uStack_120._4_4_,(uint)uStack_120), local_15c == 0))
  goto LAB_00443161;
  local_138 = FUN_0043a940();
  if (local_138 == 0) goto LAB_00443161;
  pfVar4 = (float *)(**(code **)(*param_2 + 0x88))();
  fStack_130 = *pfVar4;
  pCStack_16c = _DAT_0052c2dc;
  fStack_12c = pfVar4[1];
  iVar5 = FUN_0043a940();
  pcVar28 = CCPoint_exref;
  if (*(int *)(iVar5 + 0xc4) != 0) {
    iVar5 = FUN_0043a940();
    pcVar6 = (char *)(iVar5 + 0xb4);
    if (0xf < *(uint *)(iVar5 + 200)) {
      pcVar6 = *(char **)pcVar6;
    }
    pCVar7 = cocos2d::CCSprite::spriteWithFile(pcVar6);
    pCStack_170 = (CCProgressTimer *)(*(int *)pCVar7 + 0x80);
    cocos2d::CCPoint::CCPoint((CCPoint *)&uStack_120,0.0,1.0);
    (*(code *)*(undefined4 ****)pCStack_170)();
    (**(code **)(*(int *)pCVar7 + 0x118))();
    pCStack_174 = (CCProgressTimer *)(*(int *)pCVar7 + 0x48);
    cocos2d::CCPoint::CCPoint(aCStack_128,_DAT_0052c3a0,fStack_134 - (float)_DAT_0052c3a8);
    (**(code **)pCStack_174)();
    (**(code **)(*param_2 + 0xec))();
    pfVar4 = (float *)(**(code **)(*(int *)pCVar7 + 0x88))();
    pCStack_16c = (CCProgressTimer *)(*pfVar4 * (float)_DAT_0052c520);
  }
  cocos2d::CCSize::CCSize((CCSize *)&uStack_10c,_DAT_0052c30c,_DAT_0052c324);
  pCStack_144 = (CCSprite *)_DAT_0052c518;
  cocos2d::DropShadowInfo::DropShadowInfo
            (aDStack_4c,_DAT_0052c128,_DAT_0052c128,_DAT_0051f768,0.0,_DAT_00519edc);
  cocos2d::DropShadowInfo::DropShadowInfo
            (aDStack_fc,_DAT_0051f070,_DAT_0052c250,_DAT_0051f768,0.0,_DAT_00519edc);
  if (DAT_0059ee94 < 0x10) {
    pCStack_170 = (CCProgressTimer *)&DAT_0059ee80;
  }
  else {
    pCStack_170 = (CCProgressTimer *)DAT_0059ee80;
  }
  iVar5 = FUN_0043a940();
  if (*(uint *)(iVar5 + 0x58) < 0x10) {
    pcVar6 = (char *)(iVar5 + 0x44);
  }
  else {
    pcVar6 = *(char **)(iVar5 + 0x44);
  }
  pOVar45 = (OutlineFillInfo *)0x0;
  pDVar33 = aDStack_4c;
  CVar41 = 1;
  pCVar11 = pCStack_170;
  fVar17 = _DAT_0052c244;
  fVar37 = _DAT_0052c39c;
  pCVar8 = (CCSize *)cocos2d::CCSize::CCSize((CCSize *)&uStack_120,_DAT_0052c398,_DAT_0052c244);
  pCVar9 = cocos2d::CCLabelTTF::labelWithString
                     (pcVar6,pCVar8,CVar41,(char *)pCVar11,fVar17,fVar37,pDVar33,pOVar45);
  fVar17 = (float)pCStack_16c + (float)_DAT_0052c3a8;
  piStack_158 = (int *)(*(int *)pCVar9 + 0x48);
  dStack_118 = (double)fVar17;
  pCStack_170 = (CCProgressTimer *)
                (((fStack_130 - (float)_DAT_0052c3a8) - (float)pCStack_16c) * (float)_DAT_0052c130 +
                fVar17);
  uVar10 = cocos2d::CCPoint::CCPoint
                     ((CCPoint *)&iStack_150,(float)pCStack_170,fStack_12c - (float)_DAT_0052c3b0);
  dStack_188 = (double)CONCAT44(fStack_184,uVar10);
  (*(code *)*piStack_158)();
  pCStack_16c = (CCProgressTimer *)CONCAT13(pCStack_16c._3_1_,0xdcffff);
  (*(code *)**(undefined4 **)(pCVar9 + 0x108))();
  (**(code **)(*param_2 + 0xec))();
  pppppiVar23 = (int *****)DAT_0059ee80;
  if (DAT_0059ee94 < 0x10) {
    pppppiVar23 = &DAT_0059ee80;
  }
  pOVar43 = (OutlineFillInfo *)0x0;
  pDVar33 = (DropShadowInfo *)&uStack_10c;
  CVar41 = 1;
  fVar17 = _DAT_0052c3cc;
  fVar37 = _DAT_0052c348;
  pCVar8 = (CCSize *)cocos2d::CCSize::CCSize((CCSize *)&fStack_160,_DAT_0052c398,_DAT_0052c3c8);
  pCStack_168 = cocos2d::CCLabelTTF::labelWithString
                          ("Class",pCVar8,CVar41,(char *)pppppiVar23,fVar17,fVar37,pDVar33,pOVar43);
  iVar5 = *(int *)pCStack_168;
  pfVar4 = (float *)(**(code **)(*(int *)pCVar9 + 0x44))();
  cocos2d::CCPoint::CCPoint((CCPoint *)&iStack_150,*pfVar4,fStack_13c - (float)_DAT_0052c3c0);
  pCVar9 = pCStack_168;
  (**(code **)(iVar5 + 0x48))();
  (*(code *)**(undefined4 **)(pCVar9 + 0x108))();
  if (*(int *)(iStack_150 + 0x70) == 0) {
    FUN_0043a940();
  }
  else {
    FUN_0043a940();
  }
  (*(code *)**(undefined4 **)(pCStack_170 + 0x1d4))();
  (**(code **)(*param_2 + 0xec))();
  pCVar7 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_Separator.png");
  (**(code **)(*param_2 + 0xec))();
  iVar5 = *(int *)pCVar7;
  pfVar4 = (float *)(**(code **)(iVar5 + 0x88))();
  cocos2d::CCPoint::CCPoint
            ((CCPoint *)apvStack_14c,
             *pfVar4 * (float)_DAT_0052c130 + (float)(double)CONCAT44(uStack_140,pCStack_144),
             (float)piStack_158 - (float)_DAT_0052c380);
  (**(code **)(iVar5 + 0x48))();
  iVar5 = FUN_0043a940();
  if (*(int *)(iVar5 + 8) == 0) {
    pCVar7 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_InsetHP.png");
    dStack_188 = (double)CONCAT44(fStack_184,1);
    pCStack_144 = pCVar7;
    (**(code **)(*param_2 + 0xec))();
    fVar17 = *(float *)pCVar7;
    fStack_160 = fStack_134 - (float)_DAT_0052c510;
    pfVar4 = (float *)(**(code **)((int)fVar17 + 0x88))();
    pCStack_174 = (CCProgressTimer *)(*pfVar4 * (float)_DAT_0052c130 + (float)_DAT_0052c508);
    cocos2d::CCPoint::CCPoint((CCPoint *)&piStack_158,(float)pCStack_174,fStack_160);
    (**(code **)((int)fVar17 + 0x48))();
    pCVar11 = cocos2d::CCProgressTimer::progressWithFile("HelpTooltip_HPBar.png");
    pCVar27 = pCVar11;
    pCStack_16c = pCVar11;
    (**(code **)(*param_2 + 0xec))();
    cocos2d::CCProgressTimer::setType(pCVar11,2);
    fVar29 = (float10)FUN_0044dfb0();
    pCVar11 = pCStack_174;
    dStack_188 = (double)CONCAT44((float)(fVar29 * (float10)_DAT_0052c150),pOVar45);
    cocos2d::CCProgressTimer::setPercentage(pCStack_174,(float)(fVar29 * (float10)_DAT_0052c150));
    iVar5 = *(int *)pCVar11;
    pfVar4 = (float *)(**(code **)(*piStack_158 + 0x88))();
    fVar37 = *pfVar4 * (float)_DAT_0052c130 + (float)_DAT_0052c508;
    dStack_188 = (double)CONCAT44(fVar37,pOVar45);
    cocos2d::CCPoint::CCPoint(aCStack_164,fVar37,(float)pCStack_16c);
    (**(code **)(iVar5 + 0x48))();
    pCVar7 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_HP.png");
    (**(code **)(*param_2 + 0xec))();
    puVar12 = (undefined4 *)(*(int *)pCVar7 + 0x48);
    cocos2d::CCPoint::CCPoint((CCPoint *)&pCStack_170,_DAT_0052c3a0,fVar17);
    (*(code *)*puVar12)();
    puVar12 = (undefined4 *)(*(int *)pCVar7 + 0x80);
    cocos2d::CCPoint::CCPoint((CCPoint *)&pCStack_174,0.0,(float)_DAT_0051f190);
    (*(code *)*puVar12)();
    pCVar13 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_Bulletpoint.png");
    pCVar7 = pCVar13;
    (**(code **)(*param_2 + 0xec))();
    puVar12 = (undefined4 *)(*(int *)pCVar13 + 0x48);
    cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe80,_DAT_0052c500,(float)pOVar45);
    (*(code *)*puVar12)();
    puVar12 = (undefined4 *)(*(int *)pCVar13 + 0x80);
    piVar14 = (int *)cocos2d::CCPoint::CCPoint((CCPoint *)&fStack_184,0.0,(float)_DAT_0051f190);
    (*(code *)*puVar12)();
    cocos2d::CCSize::CCSize((CCSize *)&iStack_150,_DAT_0052c4fc,_DAT_0052c324);
    pppppiVar23 = (int *****)DAT_0059ee80;
    if (DAT_0059ee94 < 0x10) {
      pppppiVar23 = &DAT_0059ee80;
    }
    pCVar9 = cocos2d::CCLabelTTF::labelWithString
                       ("HP:",(CCSize *)&iStack_150,2,(char *)pppppiVar23,_DAT_0052c314,
                        _DAT_0052c158,(DropShadowInfo *)&fStack_134,(OutlineFillInfo *)0x0);
    iVar5 = *(int *)pCVar9;
    pfVar4 = (float *)(**(code **)(*(int *)pCVar27 + 0x88))();
    dStack_188 = (double)*pfVar4;
    pfVar4 = (float *)(**(code **)(*(int *)pCVar27 + 0x44))();
    iVar15 = (**(code **)(*(int *)pCVar27 + 0x44))();
    piVar40 = (int *)(*pfVar4 + (float)dStack_188);
    cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe88,(float)piVar40,*(float *)(iVar15 + 4));
    (**(code **)(iVar5 + 0x48))();
    FUN_0041fa50();
    uStack_48 = 0;
    std::basic_ostream<char,std::char_traits<char>_>::operator<<
              ((basic_ostream<char,std::char_traits<char>_> *)&uStack_124,*(int *)(pCVar27 + 0x38));
    FUN_004058f0();
    FUN_0041fb00();
    uStack_48 = CONCAT31(uStack_48._1_3_,1);
    (**(code **)piVar40[0x75])();
    aDStack_4c[0] = (DropShadowInfo)0x0;
    if (0xf < uStack_64) {
      operator_delete(pvStack_78);
    }
    (**(code **)(*param_2 + 0xec))();
    pppppiVar23 = (int *****)DAT_0059ee80;
    if (DAT_0059ee94 < 0x10) {
      pppppiVar23 = &DAT_0059ee80;
    }
    pCVar16 = cocos2d::CCLabelTTF::labelWithString
                        ("",(CCSize *)&fStack_160,0,(char *)pppppiVar23,_DAT_0052c314,_DAT_0052c158,
                         (DropShadowInfo *)&pCStack_144,(OutlineFillInfo *)0x0);
    iVar5 = *(int *)pCVar16;
    pfVar4 = (float *)(**(code **)(*(int *)pCVar7 + 0x44))();
    iVar15 = (**(code **)(*piVar40 + 0x44))();
    fVar17 = (float)cocos2d::CCPoint::CCPoint
                              ((CCPoint *)&stack0xfffffe68,*pfVar4 + fStack_160,
                               *(float *)(iVar15 + 4));
    (**(code **)(iVar5 + 0x48))();
    iVar5 = FUN_0043a940();
    iVar5 = *(int *)(iVar5 + 0x134);
    iVar15 = FUN_0044dbf0();
    if (iVar5 < iVar15) {
LAB_0044176f:
      (*(code *)**(undefined4 **)(pCVar9 + 0x108))();
    }
    else {
      iVar5 = FUN_0043a940();
      iVar5 = *(int *)(iVar5 + 0x134);
      iVar15 = FUN_0044dbf0();
      if (iVar15 < iVar5) goto LAB_0044176f;
    }
    uStack_70 = 0xf;
    uStack_74 = 0;
    pvStack_84 = (void *)((uint)pvStack_84 & 0xffffff00);
    FUN_004029a0();
    uStack_58 = 2;
    FUN_0041db30();
    uStack_f4 = 0;
    if (uStack_74 != 0) {
      FUN_0041dd80();
      pcVar28 = CCPoint_exref;
    }
    uStack_58 = 0;
    if (0xf < uStack_70) {
      operator_delete(pvStack_84);
    }
    iVar5 = FUN_0044dbf0();
    std::basic_ostream<char,std::char_traits<char>_>::operator<<
              ((basic_ostream<char,std::char_traits<char>_> *)&fStack_134,iVar5);
    FUN_0041fb00();
    uStack_58 = 3;
    (*(code *)**(undefined4 **)(pCVar9 + 0x1d4))();
    uStack_5c = 0;
    if (0xf < uStack_74) {
      operator_delete(pvStack_88);
    }
    (**(code **)(*param_2 + 0xec))();
    uVar39 = _DAT_0052c4f8;
    piVar18 = (int *)FUN_0044d140();
    if (((0 < (int)piVar18) || (iVar5 = FUN_0043a940(), 0 < *(int *)(iVar5 + 0x140))) &&
       (iVar5 = FUN_0044dff0(), 0 < iVar5)) {
      FUN_0043a940();
      pppppiVar23 = (int *****)DAT_0059ee80;
      if (DAT_0059ee94 < 0x10) {
        pppppiVar23 = &DAT_0059ee80;
      }
      pCVar19 = cocos2d::CCLabelTTF::labelWithString
                          ("Power:",(CCSize *)aCStack_164,0,(char *)pppppiVar23,_DAT_0052c314,
                           _DAT_0052c158,aDStack_154,(OutlineFillInfo *)0x0);
      iVar5 = *(int *)pCVar19;
      (*pcVar28)();
      (**(code **)(iVar5 + 0x48))();
      iVar5 = FUN_0043a940();
      if (*(int *)(iVar5 + 0x140) < (int)fVar17) {
        (**(code **)piVar18[0x42])();
      }
      else {
        iVar5 = FUN_0043a940();
        if ((int)fVar17 < *(int *)(iVar5 + 0x140)) {
          (**(code **)piVar18[0x42])();
        }
      }
      FUN_00402aa0();
      uStack_70._0_1_ = 4;
      FUN_00450fc0();
      uStack_70._0_1_ = 0;
      FUN_00402850();
      FUN_004d27f0();
      std::basic_ostream<char,std::char_traits<char>_>::operator<<
                ((basic_ostream<char,std::char_traits<char>_> *)apvStack_14c,(int)fVar17);
      FUN_004058f0();
      FUN_004058f0();
      puVar12 = (undefined4 *)FUN_0041fb00();
      uStack_70 = CONCAT31(uStack_70._1_3_,5);
      if (0xf < (uint)puVar12[5]) {
        puVar12 = (undefined4 *)*puVar12;
      }
      (**(code **)piVar18[0x75])();
      uStack_74 = uStack_74 & 0xffffff00;
      FUN_00402850();
      iVar5 = *piVar18;
      (*pcVar28)();
      (**(code **)(iVar5 + 0x80))();
      puVar36 = (undefined4 *)0x1;
      (**(code **)(*param_2 + 0xec))();
      if (puVar12 == (undefined4 *)0x0) {
        pcVar6 = "UI/TooltipIcon_PhysDmg.png";
      }
      else {
        pcVar6 = "UI/TooltipIcon_MagicDmg.png";
      }
      pCStack_208 = (CCSprite *)0x441b4d;
      pCStack_208 = cocos2d::CCSprite::spriteWithFile(pcVar6);
      pCStack_20c = (CCLabelTTF *)0x441b61;
      (**(code **)(*param_2 + 0xec))();
      pCStack_20c = pCVar9;
      fStack_210 = _DAT_0052c3a0;
      (*pcVar28)();
      (*(code *)*puVar36)();
      (*pcVar28)();
      (**(code **)pCStack_208)();
      pCVar7 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_Bulletpoint.png");
      (**(code **)(*param_2 + 0xec))();
      (*pcVar28)();
      (*pcRam00000000)();
      (*pcVar28)();
      (**(code **)pCVar7)();
      uVar39 = _DAT_0052c45c;
    }
    FUN_0044d5d0();
    fVar29 = (float10)FUN_0044d7c0();
    fVar37 = (float)fVar29;
    pppppiVar23 = (int *****)DAT_0059ee80;
    if (DAT_0059ee94 < 0x10) {
      pppppiVar23 = &DAT_0059ee80;
    }
    pCVar9 = cocos2d::CCLabelTTF::labelWithString
                       ("Defense:",(CCSize *)aCStack_164,0,(char *)pppppiVar23,_DAT_0052c314,
                        _DAT_0052c158,aDStack_154,(OutlineFillInfo *)0x0);
    iVar5 = *(int *)pCVar9;
    pCVar9 = _DAT_0052c4e8;
    (*pcVar28)();
    (**(code **)(iVar5 + 0x48))();
    iVar5 = FUN_0043a940();
    if (((float)*(int *)(iVar5 + 0x138) * (float)_DAT_0052c1a8 + (float)_DAT_0052c4e0 < fVar17) ||
       (iVar5 = FUN_0043a940(),
       fVar17 < (float)*(int *)(iVar5 + 0x138) * (float)_DAT_0052c1a8 - (float)_DAT_0052c4e0)) {
      (**(code **)piVar14[0x42])();
    }
    pvStack_88 = (void *)0xf;
    uStack_8c = 0;
    pvStack_9c = (void *)((uint)pvStack_9c & 0xffffff00);
    FUN_004029a0();
    uStack_70 = CONCAT31(uStack_70._1_3_,6);
    FUN_0041db30();
    uStack_10c = 0;
    if (uStack_8c != 0) {
      FUN_0041dd80();
      pcVar28 = CCPoint_exref;
    }
    uStack_70 = uStack_70 & 0xffffff00;
    if ((void *)0xf < pvStack_88) {
      operator_delete(pvStack_9c);
    }
    std::basic_ostream<char,std::char_traits<char>_>::operator<<
              ((basic_ostream<char,std::char_traits<char>_> *)apvStack_14c,
               fVar17 * (float)_DAT_0052c150);
    FUN_004058f0();
    FUN_0041fb00();
    uStack_70 = CONCAT31(uStack_70._1_3_,7);
    (**(code **)piVar14[0x75])();
    uStack_74 = uStack_74 & 0xffffff00;
    if (0xf < uStack_8c) {
      operator_delete(pvStack_a0);
    }
    iVar5 = *piVar14;
    puVar12 = (undefined4 *)(*pcVar28)();
    (**(code **)(iVar5 + 0x80))();
    (**(code **)(*param_2 + 0xec))();
    pCStack_208 = (CCSprite *)0x441eed;
    pCStack_208 = cocos2d::CCSprite::spriteWithFile("UI/TooltipIcon_PhysDef.png");
    puVar36 = (undefined4 *)0x1;
    pCStack_20c = (CCLabelTTF *)0x441f01;
    (**(code **)(*param_2 + 0xec))();
    pCStack_20c = pCVar9;
    fStack_210 = _DAT_0052c3a0;
    (*pcVar28)();
    (*(code *)*puVar12)();
    puVar12 = _DAT_0051f190;
    iVar5 = (*pcVar28)();
    (*(code *)*puVar36)();
    pCVar7 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_Bulletpoint.png");
    puVar35 = (undefined4 *)0x1;
    (**(code **)(*param_2 + 0xec))();
    fStack_210 = (float)(*(int *)pCVar7 + 0x48);
    (*pcVar28)();
    (*(code *)*puVar12)();
    puVar12 = _DAT_0051f190;
    puVar36 = (undefined4 *)(*pcVar28)();
    (*(code *)*puVar35)();
    pppppiVar23 = (int *****)DAT_0059ee80;
    if (DAT_0059ee94 < 0x10) {
      pppppiVar23 = &DAT_0059ee80;
    }
    puStack_264 = (undefined4 *)0x44201d;
    pCVar9 = cocos2d::CCLabelTTF::labelWithString
                       ("Resist:",(CCSize *)&stack0xfffffe38,0,(char *)pppppiVar23,_DAT_0052c314,
                        _DAT_0052c158,(DropShadowInfo *)&stack0xfffffe48,(OutlineFillInfo *)0x0);
    iVar15 = *(int *)pCVar9;
    (*pcVar28)();
    (**(code **)(iVar15 + 0x48))();
    iVar15 = FUN_0043a940();
    uStack_234 = *(uint *)(iVar15 + 0x13c);
    if ((float)puVar12 <= (float)(int)uStack_234 * (float)_DAT_0052c1a8 + (float)_DAT_0052c4e0) {
      iVar15 = FUN_0043a940();
      uStack_234 = *(uint *)(iVar15 + 0x13c);
      if ((float)puVar12 < (float)(int)uStack_234 * (float)_DAT_0052c1a8 - (float)_DAT_0052c4e0)
      goto LAB_004420d1;
    }
    else {
LAB_004420d1:
      (*(code *)**(undefined4 **)(iVar5 + 0x108))();
    }
    uStack_ec = 0xf;
    uStack_f0 = 0;
    pvStack_100 = (void *)((uint)pvStack_100 & 0xffffff00);
    FUN_004029a0();
    uStack_d4 = 8;
    FUN_0041db30();
    pCStack_170 = (CCProgressTimer *)0x0;
    if (uStack_f0 != 0) {
      FUN_0041dd80();
      pcVar28 = CCPoint_exref;
    }
    uStack_d4 = 0;
    if (0xf < uStack_ec) {
      operator_delete(pvStack_100);
    }
    std::basic_ostream<char,std::char_traits<char>_>::operator<<
              ((basic_ostream<char,std::char_traits<char>_> *)&stack0xfffffe50,
               (float)puVar12 * (float)_DAT_0052c150);
    FUN_004058f0();
    puVar12 = (undefined4 *)FUN_0041fb00();
    uStack_d4 = 9;
    if (0xf < (uint)puVar12[5]) {
      puVar12 = (undefined4 *)*puVar12;
    }
    (*(code *)**(undefined4 **)(iVar5 + 0x1d4))();
    uStack_d8 = 0;
    if (0xf < uStack_f0) {
      operator_delete(pvStack_104);
    }
    puVar34 = (undefined4 *)0x1;
    (**(code **)(*param_2 + 0xec))();
    pCVar13 = cocos2d::CCSprite::spriteWithFile("UI/TooltipIcon_MagicRes.png");
    puStack_264 = (undefined4 *)0x44225d;
    pCVar7 = pCVar13;
    (**(code **)(*param_2 + 0xec))();
    puStack_264 = (undefined4 *)0x0;
    iVar15 = *(int *)pCVar13 + 0x48;
    uStack_268 = _DAT_0052c45c;
    iStack_26c = 0x442280;
    iStack_26c = (*pcVar28)();
    puStack_270 = (undefined4 *)0x44228b;
    (*(code *)*puVar34)();
    puStack_270 = _DAT_0051f190;
    puStack_274 = (undefined4 *)0x0;
    iStack_278 = 0x4422ac;
    iStack_278 = (*pcVar28)();
    (**(code **)pCVar7)();
    pCVar13 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_Bulletpoint.png");
    (**(code **)(*param_2 + 0xec))();
    puVar35 = _DAT_0052c450;
    iStack_26c = *(int *)pCVar13 + 0x48;
    (*pcVar28)();
    (*(code *)*puStack_274)();
    iStack_278 = *(int *)pCVar13 + 0x80;
    puVar20 = (undefined4 *)(*pcVar28)();
    (**(code **)pCVar13)();
    iVar5 = *(int *)(iVar15 + 0x188);
    if (*(int *)(iVar15 + 0x188) <= *(int *)(iVar15 + 400)) {
      iVar5 = *(int *)(iVar15 + 400);
    }
    iVar21 = FUN_0044dff0();
    puStack_274 = (undefined4 *)(iVar21 + iVar5);
    iVar5 = FUN_0044de70();
    if (((0 < (int)puStack_274) && (0 < *(int *)(iVar15 + 0x14c))) ||
       ((0 < iVar5 && (0 < *(int *)(iVar15 + 0x144))))) {
      pppppiVar23 = (int *****)DAT_0059ee80;
      if (DAT_0059ee94 < 0x10) {
        pppppiVar23 = &DAT_0059ee80;
      }
      pOVar43 = (OutlineFillInfo *)0x0;
      pDVar33 = (DropShadowInfo *)&fStack_210;
      CVar41 = 2;
      fVar17 = _DAT_0052c314;
      fVar32 = _DAT_0052c348;
      pCVar8 = (CCSize *)cocos2d::CCSize::CCSize((CCSize *)&iStack_26c,_DAT_0052c4c8,_DAT_0052c324);
      pcVar6 = (char *)FUN_004d27f0();
      pCVar9 = cocos2d::CCLabelTTF::labelWithString
                         (pcVar6,pCVar8,CVar41,(char *)pppppiVar23,fVar17,fVar32,pDVar33,pOVar43);
      uVar10 = (*pcVar28)();
      (*(code *)*puVar34)();
      dVar30 = (double)CONCAT44(uVar10,_DAT_0051f190);
      pcVar22 = (code *)(*pcVar28)();
      (*(code *)*puVar20)();
      puVar34 = (undefined4 *)0x1;
      (**(code **)(*param_2 + 0xec))();
      pfVar4 = (float *)(**(code **)(*(int *)pCVar9 + 0x44))();
      puStack_274 = (undefined4 *)(*pfVar4 + (float)_DAT_0052c258);
      puStack_270 = (undefined4 *)(pfVar4[1] + (float)_DAT_0052c4c0);
      pCVar13 = cocos2d::CCSprite::spriteWithFile("UI/TooltipIcon_Range.png");
      (**(code **)(*param_2 + 0xec))();
      iVar5 = *(int *)pCVar13 + 0x80;
      ppppuVar31 = (undefined4 ****)0x0;
      puVar20 = (undefined4 *)(*pcVar28)();
      (*(code *)*puVar34)();
      (**(code **)(*(int *)pCVar13 + 0x48))();
      puVar34 = (undefined4 *)0x0;
      if (0 < iVar5) {
        do {
          fVar32 = (float)((ulonglong)dVar30 >> 0x20);
          pCVar13 = cocos2d::CCSprite::spriteWithFile("TooltipIcon_RangeTile.png");
          iVar15 = 1;
          (**(code **)(*param_2 + 0xec))();
          (**(code **)(*(int *)pCVar13 + 0x28))();
          (*pcVar28)();
          (*(code *)*puVar35)();
          pfVar4 = (float *)(**(code **)(*(int *)pCVar13 + 0x88))();
          fVar17 = fVar32 + (float)_DAT_0052c4b8 + (float)iVar15 * *pfVar4;
          pCStack_2f4 = (CCSprite *)0x4425ed;
          pCStack_2f4 = (CCSprite *)(*pcVar28)();
          uStack_2f8 = (undefined4 *)0x4425f9;
          (**(code **)((int)fVar32 + 0x48))();
          uStack_2f8 = (undefined4 *)0x442605;
          pfVar4 = (float *)(**(code **)(*(int *)pCVar13 + 0x88))();
          dVar30 = (double)*pfVar4;
          uStack_2f8 = (undefined4 *)0x442614;
          (**(code **)(*(int *)pCVar13 + 0x44))();
          puVar34 = (undefined4 *)((int)fVar17 + 1);
        } while ((int)puVar34 < iVar5);
      }
      pppppiVar23 = (int *****)DAT_0059ee80;
      if (DAT_0059ee94 < 0x10) {
        pppppiVar23 = &DAT_0059ee80;
      }
      pCVar19 = cocos2d::CCLabelTTF::labelWithString
                          ("9",(char *)pppppiVar23,_DAT_0052c39c,(DropShadowInfo *)&stack0xfffffdb8,
                           (OutlineFillInfo *)0x0);
      pCVar9 = pCVar19;
      (**(code **)(*param_2 + 0xec))();
      dVar30 = (double)CONCAT44(pCVar9,_DAT_0051f190);
      iVar15 = *(int *)pCVar19 + 0x80;
      (*pcVar28)();
      (*(code *)*puVar20)();
      (**(code **)(*(int *)pCVar19 + 0x48))();
      iVar5 = FUN_0043a940();
      iVar5 = *(int *)(iVar5 + 0x14c);
      iVar21 = FUN_0044dff0();
      if (iVar5 < iVar21) {
LAB_0044271e:
        (*(code *)**(undefined4 **)(pCVar19 + 0x108))();
      }
      else {
        iVar5 = FUN_0043a940();
        iVar5 = *(int *)(iVar5 + 0x14c);
        iVar21 = FUN_0044dff0();
        if (iVar21 < iVar5) goto LAB_0044271e;
      }
      dStack_188 = (double)CONCAT44(fStack_184,0xf);
      uVar44 = 0;
      pvVar42 = (void *)(uVar39 & 0xffffff00);
      pCStack_2f4 = (CCSprite *)0x442772;
      FUN_004029a0();
      pCStack_170 = (CCProgressTimer *)CONCAT31(pCStack_170._1_3_,10);
      FUN_0041db30();
      pCStack_20c = (CCLabelTTF *)0x0;
      if (uVar44 != 0) {
        FUN_0041dd80();
        pcVar28 = CCPoint_exref;
      }
      pCStack_170 = (CCProgressTimer *)((uint)pCStack_170 & 0xffffff00);
      if (0xf < pOVar45) {
        operator_delete(pvVar42);
      }
      std::basic_ostream<char,std::char_traits<char>_>::operator<<
                ((basic_ostream<char,std::char_traits<char>_> *)&stack0xfffffdb4,iVar15);
      puVar35 = (undefined4 *)FUN_0041fb00();
      pCStack_170 = (CCProgressTimer *)CONCAT31(pCStack_170._1_3_,0xb);
      if (0xf < (uint)puVar35[5]) {
        puVar35 = (undefined4 *)*puVar35;
      }
      (**(code **)puVar34[0x75])();
      pCStack_174 = (CCProgressTimer *)((uint)pCStack_174 & 0xffffff00);
      if (0xf < uVar44) {
        pCStack_2f4 = (CCSprite *)0x442856;
        operator_delete(pCVar16);
      }
      pCStack_2f4 = (CCSprite *)0x442872;
      pCVar13 = cocos2d::CCSprite::spriteWithFile("UI/TooltipIcon_Movement.png");
      uStack_2f8 = (undefined4 *)0x442886;
      pCStack_2f4 = pCVar13;
      (**(code **)(*param_2 + 0xec))();
      uStack_2f8 = _DAT_0051f190;
      uVar10 = (*pcVar28)();
      (*pcVar22)(uVar10);
      (**(code **)(*(int *)pCVar13 + 0x48))(&stack0xfffffd44);
      if (0 < (int)puVar35) {
        do {
          fVar32 = (float)((ulonglong)dVar30 >> 0x20);
          pCVar13 = cocos2d::CCSprite::spriteWithFile("TooltipIcon_MovementTile.png");
          iVar15 = 1;
          (**(code **)(*param_2 + 0xec))(pCVar13);
          (**(code **)(*(int *)pCVar13 + 0x28))(0x3f800000);
          uVar10 = (*pcVar28)(0,_DAT_0051f190);
          (*(code *)*puVar34)(uVar10);
          pfVar4 = (float *)(**(code **)(*(int *)pCVar13 + 0x88))();
          fVar17 = fVar32 + (float)_DAT_0052c4b8 + (float)iVar15 * *pfVar4;
          uVar10 = (*pcVar28)(fVar17,iVar5);
          (**(code **)((int)fVar32 + 0x48))(uVar10);
          pfVar4 = (float *)(**(code **)(*(int *)pCVar13 + 0x88))();
          dVar30 = (double)*pfVar4;
          (**(code **)(*(int *)pCVar13 + 0x44))();
        } while ((int)fVar17 + 1 < (int)puVar35);
      }
      pppppiVar23 = (int *****)DAT_0059ee80;
      if (DAT_0059ee94 < 0x10) {
        pppppiVar23 = &DAT_0059ee80;
      }
      pCVar9 = cocos2d::CCLabelTTF::labelWithString
                         ("9",(char *)pppppiVar23,_DAT_0052c39c,(DropShadowInfo *)&stack0xfffffd84,
                          (OutlineFillInfo *)0x0);
      (**(code **)(*param_2 + 0xec))(pCVar9,1);
      iVar5 = *(int *)pCVar9;
      uVar10 = cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffd50,0.0,(float)_DAT_0051f190);
      (**(code **)(iVar5 + 0x80))(uVar10);
      (**(code **)(*(int *)pCVar9 + 0x48))(&stack0xfffffd24);
      iVar5 = puVar35[10];
      FUN_0043ab00();
      if (ppppuVar31 == DAT_0059f370) {
        if ((iVar5 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar5)) {
          iVar5 = 0;
        }
        else {
          iVar5 = *(int *)(DAT_0059f35c + iVar5 * 4);
        }
      }
      else {
        iVar5 = *(int *)(DAT_0059f35c + (int)ppppuVar31[4] * 4);
      }
      iVar5 = *(int *)(iVar5 + 0x144);
      iVar15 = FUN_0044de70();
      if (iVar5 < iVar15) {
        uVar3 = 0x32;
        uStack_2f8._0_2_ = 0xff32;
LAB_00442aed:
        uStack_2f8._0_3_ = CONCAT12(uVar3,(undefined2)uStack_2f8);
        (*(code *)*piVar40)(&uStack_2f8);
      }
      else {
        iVar5 = FUN_0043a940(puVar35[10]);
        iVar5 = *(int *)(iVar5 + 0x144);
        iVar15 = FUN_0044de70();
        puVar35 = uStack_2f8;
        if (iVar15 < iVar5) {
          uVar3 = 100;
          uStack_2f8._0_2_ = 0x64ff;
          uStack_2f8._3_1_ = SUB41(puVar35,3);
          goto LAB_00442aed;
        }
      }
      uVar39 = 0xf;
      iVar5 = 0;
      puVar38 = (undefined1 *)((uint)fVar37 & 0xffffff00);
      FUN_004029a0(&DAT_0051b42c,0);
      if ((uStack_234 & 1) != 0) {
        operator_delete((void *)*puStack_264);
      }
      std::basic_streambuf<char,std::char_traits<char>_>::setg
                ((basic_streambuf<char,std::char_traits<char>_> *)&puStack_274,(char *)0x0,
                 (char *)0x0,(char *)0x0);
      *(undefined4 *)pCVar7 = 0;
      *puVar12 = 0;
      *puVar36 = 0;
      puVar26 = puVar38;
      if (uVar39 < 0x10) {
        puVar26 = &stack0xfffffe38;
      }
      if (iVar5 != 0) {
        FUN_0041dd80(puVar26);
      }
      if (0xf < uVar39) {
        operator_delete(puVar38);
      }
      std::basic_ostream<char,std::char_traits<char>_>::operator<<
                ((basic_ostream<char,std::char_traits<char>_> *)&iStack_278,0);
      puVar12 = (undefined4 *)FUN_0041fb00();
      if (0xf < (uint)puVar12[5]) {
        puVar12 = (undefined4 *)*puVar12;
      }
      (*(code *)*puStack_dc)(puVar12);
      uStack_120._0_4_ = (uint)uStack_120 & 0xffffff00;
      pcVar28 = CCPoint_exref;
      if (0xf < local_138) {
        operator_delete(apvStack_14c[0]);
        pcVar28 = CCPoint_exref;
      }
    }
    pCVar13 = cocos2d::CCSprite::spriteWithFile("HelpTooltip_SeparatorWide.png");
    iVar5 = 1;
    pCVar7 = pCVar13;
    (**(code **)(*param_2 + 0xec))();
    (**(code **)(*(int *)pCVar13 + 0x88))();
    puVar12 = (undefined4 *)(*pcVar28)();
    (*pcRam00000048)();
    cocos2d::CCSize::CCSize((CCSize *)&stack0xfffffdb8,_DAT_0052c32c,_DAT_0052c4a8);
    pppppiVar23 = (int *****)DAT_0059ee80;
    if (DAT_0059ee94 < 0x10) {
      pppppiVar23 = &DAT_0059ee80;
    }
    pCVar9 = cocos2d::CCLabelTTF::labelWithString
                       ("<help text>",(CCSize *)&stack0xfffffdb8,0,(char *)pppppiVar23,_DAT_0052c39c
                        ,_DAT_0052c158,(DropShadowInfo *)&stack0xfffffddc,(OutlineFillInfo *)0x0);
    (*pcVar28)();
    (**(code **)pCVar7)();
    (*pcVar28)();
    (*(code *)*puVar12)();
    pppuVar24 = DAT_0059f370[1];
    cVar1 = *(char *)((int)pppuVar24 + 0x15);
    while (cVar1 == '\0') {
      if ((int)pppuVar24[3] < *(int *)(iVar5 + 0x28)) {
        pppuVar24 = (undefined4 ***)pppuVar24[2];
      }
      else {
        pppuVar24 = (undefined4 ***)*pppuVar24;
      }
      cVar1 = *(char *)((int)pppuVar24 + 0x15);
    }
    (*(code *)**(undefined4 **)(pCVar9 + 0x1d4))();
    (**(code **)(*param_2 + 0xec))();
    pCStack_144 = (CCSprite *)((float)pCStack_144 + (float)_DAT_0052c120);
    pCStack_170 = (CCProgressTimer *)abStack_98;
    *(undefined ***)((int)&iStack_e8 + *(int *)(iStack_e8 + 4)) = &PTR_FUN_0051cb54;
    pCStack_16c = (CCProgressTimer *)&ppuStack_e4;
    ppuStack_e4 = &PTR_FUN_0051cb14;
    uStack_c._0_1_ = 0xf;
    uStack_c._1_3_ = 0;
    if ((uStack_a4 & 1) != 0) {
      pcVar6 = std::basic_streambuf<char,std::char_traits<char>_>::pptr
                         ((basic_streambuf<char,std::char_traits<char>_> *)pCStack_16c);
      if (pcVar6 == (char *)0x0) {
        dStack_188 = (double)CONCAT44(fStack_184,0x442edb);
        std::basic_streambuf<char,std::char_traits<char>_>::egptr
                  ((basic_streambuf<char,std::char_traits<char>_> *)&ppuStack_e4);
      }
      else {
        dStack_188 = (double)CONCAT44(fStack_184,0x442ed3);
        std::basic_streambuf<char,std::char_traits<char>_>::epptr
                  ((basic_streambuf<char,std::char_traits<char>_> *)&ppuStack_e4);
      }
      std::basic_streambuf<char,std::char_traits<char>_>::eback
                ((basic_streambuf<char,std::char_traits<char>_> *)&ppuStack_e4);
      pcVar6 = std::basic_streambuf<char,std::char_traits<char>_>::eback
                         ((basic_streambuf<char,std::char_traits<char>_> *)&ppuStack_e4);
      dStack_188 = (double)CONCAT44(fStack_184,pcVar6);
      operator_delete(pcVar6);
    }
    dStack_188 = (double)((ulonglong)dStack_188 & 0xffffffff00000000);
    std::basic_streambuf<char,std::char_traits<char>_>::setg
              ((basic_streambuf<char,std::char_traits<char>_> *)&ppuStack_e4,(char *)0x0,(char *)0x0
               ,(char *)0x0);
    dStack_188 = (double)((ulonglong)dStack_188 & 0xffffffff00000000);
    std::basic_streambuf<char,std::char_traits<char>_>::setp
              ((basic_streambuf<char,std::char_traits<char>_> *)&ppuStack_e4,(char *)0x0,(char *)0x0
              );
    uStack_a4 = uStack_a4 & 0xfffffffe;
    uStack_a8 = 0;
    uStack_c = CONCAT31(uStack_c._1_3_,0xe);
    std::basic_streambuf<char,std::char_traits<char>_>::
    ~basic_streambuf<char,std::char_traits<char>_>
              ((basic_streambuf<char,std::char_traits<char>_> *)&ppuStack_e4);
    uStack_c = 0xffffffff;
    std::basic_ostream<char,std::char_traits<char>_>::~basic_ostream<char,std::char_traits<char>_>
              (abStack_e0);
    std::basic_ios<char,std::char_traits<char>_>::~basic_ios<char,std::char_traits<char>_>
              (abStack_98);
  }
  iVar5 = *(int *)(local_15c + 0x28);
  CVar2 = ((CCProgressTimer *)DAT_0059f370[1])[0x15];
  pCVar11 = (CCProgressTimer *)DAT_0059f370[1];
  pCStack_170 = (CCProgressTimer *)DAT_0059f370;
  while (pCVar27 = pCVar11, CVar2 == (CCProgressTimer)0x0) {
    if ((int)*(undefined4 ****)(pCVar27 + 0xc) < iVar5) {
      pCVar11 = *(CCProgressTimer **)(pCVar27 + 8);
      pCVar27 = pCStack_170;
    }
    else {
      pCVar11 = *(CCProgressTimer **)pCVar27;
    }
    CVar2 = pCVar11[0x15];
    pCStack_170 = pCVar27;
  }
  if ((pCStack_170 == (CCProgressTimer *)DAT_0059f370) ||
     (iVar5 < (int)*(undefined4 ****)(pCStack_170 + 0xc))) {
    pCStack_16c = (CCProgressTimer *)DAT_0059f370;
    ppCVar25 = &pCStack_16c;
  }
  else {
    ppCVar25 = &pCStack_170;
  }
  if (*ppCVar25 == (CCProgressTimer *)DAT_0059f370) {
    if ((iVar5 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar5)) {
      iVar5 = 0;
    }
    else {
      iVar5 = *(int *)(DAT_0059f35c + iVar5 * 4);
    }
  }
  else {
    iVar5 = *(int *)(DAT_0059f35c + (int)*(undefined4 ****)(*ppCVar25 + 0x10) * 4);
  }
  if ((*(int *)(iVar5 + 8) != 2) && (iVar5 = FUN_0043a940(), *(int *)(iVar5 + 8) != 1)) {
    iVar5 = FUN_0043a940();
    if (*(int *)(iVar5 + 8) != 3) goto LAB_00443161;
  }
  uStack_120 = (double)(fStack_12c - (float)pCStack_144);
  pCStack_170 = (CCProgressTimer *)((fStack_12c - (float)pCStack_144) - (float)_DAT_0052c4d0);
  cocos2d::CCSize::CCSize((CCSize *)&fStack_130,_DAT_0052c32c,(float)pCStack_170);
  pppppiVar23 = (int *****)DAT_0059ee80;
  if (DAT_0059ee94 < 0x10) {
    pppppiVar23 = &DAT_0059ee80;
  }
  pCVar9 = cocos2d::CCLabelTTF::labelWithString
                     ("<help text>",(CCSize *)&fStack_130,0x11,(char *)pppppiVar23,_DAT_0052c314,
                      _DAT_0052c158,aDStack_fc,(OutlineFillInfo *)0x0);
  iVar5 = *(int *)pCVar9;
  cocos2d::CCPoint::CCPoint(aCStack_128,0.0,1.0);
  (**(code **)(iVar5 + 0x80))();
  pCStack_174 = (CCProgressTimer *)(float)(double)CONCAT44((uint)uStack_120,uStack_124);
  iVar5 = *(int *)pCVar9;
  cocos2d::CCPoint::CCPoint(aCStack_108,_DAT_0052c4a4,(float)pCStack_174);
  (**(code **)(iVar5 + 0x48))();
  FUN_0043ab00();
  (*(code *)**(undefined4 **)(pCVar9 + 0x1d4))();
  (**(code **)(*param_2 + 0xec))();
LAB_00443161:
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)&pCStack_174);
  return;
}



