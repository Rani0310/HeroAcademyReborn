// ==== 0042bb40  per-target resolver (heal branch + overheal clamp)  FUN_0042bb40 ====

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



// ==== 0044e760  computes the F multiplier Power is scaled by  FUN_0044e760 ====

float10 FUN_0044e760(int *param_1,int *param_2)

{
  int in_EAX;
  int iVar1;
  int iVar2;
  int iVar3;
  int iVar4;
  uint uVar5;
  float local_8;
  
  iVar1 = FUN_0043a940(*(undefined4 *)(in_EAX + 0x28));
  iVar1 = *(int *)(iVar1 + 0x204);
  local_8 = 1.0;
  iVar2 = *param_1;
  iVar4 = *param_2;
  if ((iVar2 != iVar4) || (param_1[1] != param_2[1])) {
    if (*(char *)(iVar1 + 0x75) == '\0') {
      uVar5 = param_1[1] - param_2[1] >> 0x1f;
      iVar3 = (param_1[1] - param_2[1] ^ uVar5) - uVar5;
      uVar5 = iVar2 - iVar4 >> 0x1f;
      iVar2 = (iVar2 - iVar4 ^ uVar5) - uVar5;
      if (iVar2 <= iVar3) {
        iVar2 = iVar3;
      }
      iVar4 = 0;
      if (3 < iVar2) {
        iVar3 = (iVar2 - 4U >> 2) + 1;
        iVar4 = iVar3 * 4;
        do {
          iVar3 = iVar3 + -1;
          local_8 = local_8 * *(float *)(iVar1 + 0x4c) * *(float *)(iVar1 + 0x4c) *
                    *(float *)(iVar1 + 0x4c) * *(float *)(iVar1 + 0x4c);
        } while (iVar3 != 0);
      }
      if (iVar4 < iVar2) {
        iVar2 = iVar2 - iVar4;
        do {
          iVar2 = iVar2 + -1;
          local_8 = local_8 * *(float *)(iVar1 + 0x4c);
        } while (iVar2 != 0);
      }
    }
    else if ((iVar2 != iVar4) || (param_1[1] != param_2[1])) {
      return (float10)*(float *)(iVar1 + 0x4c);
    }
  }
  return (float10)local_8;
}



// ==== 004490e0  HP pool mutator (damage AND healing)  FUN_004490e0 ====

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



// ==== 0044dbf0  max-value getter used to clamp the pool  FUN_0044dbf0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0044dbf0(int param_1,char param_2)

{
  undefined4 uVar1;
  int iVar2;
  int iVar3;
  int local_14;
  int local_10;
  int local_8;
  
  iVar2 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_8 = *(int *)(iVar2 + 0x134);
  if (*(int *)(param_1 + 0x50) != 0) {
    local_10 = 0;
    iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < iVar2) {
      do {
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(local_10);
        if (iVar2 != 0) {
          iVar2 = *(int *)(iVar2 + 0x28);
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if ((iVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar2)) goto LAB_0044dd07;
            iVar2 = *(int *)(DAT_0059f35c + iVar2 * 4);
          }
          else {
            iVar2 = *(int *)(DAT_0059f35c + *(int *)(local_14 + 0x10) * 4);
          }
          if (((iVar2 != 0) && (*(int *)(iVar2 + 8) - 1U < 2)) && (*(int *)(iVar2 + 0x1fc) != 0)) {
            uVar1 = *(undefined4 *)(param_1 + 0x28);
            FUN_0043a940(uVar1);
            FUN_0048ce00(0x3f800000);
            iVar2 = FUN_004f30a0();
            if ((param_2 == '\0') || (iVar3 = FUN_0043a940(uVar1), *(int *)(iVar3 + 0x134) < iVar2))
            {
              iVar3 = FUN_0043a940(uVar1);
              local_8 = local_8 + (iVar2 - *(int *)(iVar3 + 0x134));
            }
          }
        }
LAB_0044dd07:
        local_10 = local_10 + 1;
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (local_10 < iVar2);
    }
  }
  FUN_00436ff0((float)(*(int *)(param_1 + 0x60) + local_8) / (float)_DAT_0052c258 +
               (float)_DAT_0052c130);
  FUN_004f30a0();
  return;
}



// ==== 00448a70  mitigation dispatcher  FUN_00448a70 ====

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



