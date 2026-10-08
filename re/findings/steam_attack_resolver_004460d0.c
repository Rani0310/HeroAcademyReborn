================= 004460d0 FUN_004460d0 size=6830 =================
callers:
  0042c034  0042bb40 FUN_0042bb40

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


---- raw disasm ----
004460d0  PUSH EBP
004460d1  MOV EBP,ESP
004460d3  PUSH -0x1
004460d5  PUSH 0x502417
004460da  MOV EAX,FS:[0x0]
004460e0  PUSH EAX
004460e1  SUB ESP,0x158
004460e7  MOV EAX,[0x00590580]
004460ec  XOR EAX,EBP
004460ee  MOV dword ptr [EBP + -0x14],EAX
004460f1  PUSH EBX
004460f2  PUSH ESI
004460f3  PUSH EDI
004460f4  PUSH EAX
004460f5  LEA EAX,[EBP + -0xc]
004460f8  MOV FS:[0x0],EAX
004460fe  MOV EAX,dword ptr [EBP + 0x8]
00446101  MOV EDI,ECX
00446103  MOV dword ptr [EBP + 0xffffff58],0x0
0044610d  MOV ESI,dword ptr [EDI + 0x20]
00446110  MOV EBX,EDX
00446112  MOV dword ptr [EBP + 0xffffff4c],EDI
00446118  MOV dword ptr [EBP + 0xffffff08],EBX
0044611e  MOV dword ptr [EBP + 0xffffff30],EAX
00446124  TEST ESI,ESI
00446126  JZ 0x00447b65
0044612c  MOV EAX,dword ptr [EDI + 0x28]
0044612f  PUSH EAX
00446130  CALL 0x0043a940
00446135  TEST EAX,EAX
00446137  JZ 0x00447b65
0044613d  CMP dword ptr [EBP + 0xffffff30],0x0
00446144  JZ 0x00447b65
0044614a  MOV EAX,dword ptr [EDI + 0x28]
0044614d  PUSH EAX
0044614e  CALL 0x0043a940
00446153  MOV EAX,dword ptr [EAX + 0x204]
00446159  MOV dword ptr [EBP + 0xffffff50],EAX
0044615f  TEST EAX,EAX
00446161  JZ 0x00447b65
00446167  TEST EBX,EBX
00446169  JS 0x00446186
0044616b  MOV ECX,dword ptr [ESI + 0x44]
0044616e  SUB ECX,dword ptr [ESI + 0x40]
00446171  SAR ECX,0x2
00446174  CMP EBX,ECX
00446176  JGE 0x00446186
00446178  MOV EDX,dword ptr [ESI + 0x40]
0044617b  MOV EAX,dword ptr [EDX + EBX*0x4]
0044617e  MOV dword ptr [EBP + 0xffffff2c],EAX
00446184  JMP 0x00446190
00446186  MOV dword ptr [EBP + 0xffffff2c],0x0
00446190  MOV EBX,dword ptr [EDI + 0x24]
00446193  MOV ECX,dword ptr [EBP + 0xffffff30]
00446199  CALL 0x004314e0
0044619e  MOV EBX,EAX
004461a0  MOV ESI,EDI
004461a2  MOV dword ptr [EBP + 0xffffff20],EBX
004461a8  CALL 0x0044dfb0
004461ad  FSTP float ptr [EBX + 0x10]
004461b0  MOV ECX,dword ptr [EBP + 0xffffff2c]
004461b6  PUSH EDI
004461b7  CALL 0x0044d140
004461bc  MOV ECX,dword ptr [EBP + 0xffffff50]
004461c2  MOV dword ptr [EBX + 0x30],EAX
004461c5  MOV ECX,dword ptr [ECX + 0xa0]
004461cb  MOV EAX,dword ptr [EDI + 0x54]
004461ce  CMP EAX,ECX
004461d0  JL 0x00447b65
004461d6  MOV EDX,dword ptr [EBP + 0xffffff50]
004461dc  MOV EBX,dword ptr [EBP + 0xffffff08]
004461e2  SUB EAX,ECX
004461e4  MOV dword ptr [EDI + 0x54],EAX
004461e7  CMP dword ptr [EDX + 0x1c],0x0
004461eb  MOV byte ptr [EBP + 0xfffffebc],0x0
004461f2  MOV byte ptr [EBP + 0xffffff42],0x0
004461f9  JLE 0x0044623b
004461fb  PUSH 0x1
004461fd  MOV ECX,EBX
004461ff  CALL 0x0044e6e0
00446204  PUSH EDI
00446205  MOV ESI,EAX
00446207  CALL 0x0044dff0
0044620c  CMP ESI,EAX
0044620e  JLE 0x0044623b
00446210  MOV EAX,dword ptr [EBP + 0xffffff2c]
00446216  MOV ECX,dword ptr [EAX + 0x48]
00446219  MOV dword ptr [EBP + 0xfffffeb0],ECX
0044621f  MOV ECX,dword ptr [EAX + 0x4c]
00446222  CMP ECX,dword ptr [EDI + 0x4c]
00446225  JNZ 0x0044623b
00446227  MOV EDX,dword ptr [EBP + 0xffffff30]
0044622d  PUSH EDX
0044622e  MOV ECX,EDI
00446230  CALL 0x00448960
00446235  MOV byte ptr [EBP + 0xffffff42],AL
0044623b  PUSH 0x1
0044623d  MOV ECX,EBX
0044623f  MOV ESI,EDI
00446241  MOV byte ptr [EBP + 0xffffff5f],0x0
00446248  CALL 0x0044e6e0
0044624d  CMP EAX,0x1
00446250  JLE 0x00446259
00446252  MOV byte ptr [EBP + 0xffffff5f],0x1
00446259  XOR EAX,EAX
0044625b  MOV dword ptr [EBP + 0xfffffecc],EAX
00446261  MOV dword ptr [EBP + 0xfffffed0],EAX
00446267  MOV dword ptr [EBP + 0xfffffed4],EAX
0044626d  MOV dword ptr [EBP + -0x4],EAX
00446270  MOV byte ptr [EBP + 0xffffff43],AL
00446276  MOV dword ptr [EBP + 0xfffffedc],EAX
0044627c  MOV dword ptr [EBP + 0xfffffee0],EAX
00446282  MOV dword ptr [EBP + 0xfffffee4],EAX
00446288  MOV ECX,dword ptr [EBP + 0xffffff50]
0044628e  MOV byte ptr [EBP + -0x4],0x1
00446292  CMP dword ptr [ECX + 0x2c],EAX
00446295  JLE 0x00446369
0044629b  CMP dword ptr [ECX + 0x30],EAX
0044629e  JLE 0x00446369
004462a4  CMP byte ptr [ECX + 0x38],AL
004462a7  JNZ 0x00446369
004462ad  LEA EBX,[EBP + 0xfffffecc]
004462b3  MOV byte ptr [EBP + 0xffffff43],0x1
004462ba  CALL 0x004365b0
004462bf  MOV EAX,dword ptr [EBP + 0xffffff50]
004462c5  MOV EAX,dword ptr [EAX + 0x30]
004462c8  MOV ECX,dword ptr [EDI + 0x24]
004462cb  PUSH EAX
004462cc  PUSH ECX
004462cd  MOV ECX,dword ptr [EBP + 0xffffff2c]
004462d3  PUSH ECX
004462d4  LEA EDX,[EBP + 0xfffffedc]
004462da  PUSH EDX
004462db  MOV ECX,EDI
004462dd  CALL 0x0044eb30
004462e2  MOV ECX,dword ptr [EBP + 0xfffffee0]
004462e8  MOV EBX,dword ptr [EBP + 0xfffffedc]
004462ee  SUB ECX,EBX
004462f0  MOV EAX,0x66666667
004462f5  IMUL ECX
004462f7  SAR EDX,0x3
004462fa  MOV EAX,EDX
004462fc  SHR EAX,0x1f
004462ff  XOR ESI,ESI
00446301  ADD EAX,EDX
00446303  JZ 0x004463a6
00446309  MOV dword ptr [EBP + 0xffffff28],ESI
0044630f  MOV ECX,dword ptr [EBP + 0xffffff28]
00446315  MOV EAX,dword ptr [EBX + ECX*0x1]
00446318  TEST EAX,EAX
0044631a  JZ 0x00446342
0044631c  MOV EDX,dword ptr [EAX + 0x24]
0044631f  LEA EAX,[EBP + 0xffffff1c]
00446325  LEA EDI,[EBP + 0xfffffecc]
0044632b  MOV dword ptr [EBP + 0xffffff1c],EDX
00446331  CALL 0x004363f0
00446336  MOV EBX,dword ptr [EBP + 0xfffffedc]
0044633c  MOV EDI,dword ptr [EBP + 0xffffff4c]
00446342  MOV ECX,dword ptr [EBP + 0xfffffee0]
00446348  ADD dword ptr [EBP + 0xffffff28],0x14
0044634f  SUB ECX,EBX
00446351  MOV EAX,0x66666667
00446356  IMUL ECX
00446358  SAR EDX,0x3
0044635b  MOV EAX,EDX
0044635d  SHR EAX,0x1f
00446360  INC ESI
00446361  ADD EAX,EDX
00446363  CMP ESI,EAX
00446365  JC 0x0044630f
00446367  JMP 0x004463a6
00446369  CMP byte ptr [EBP + 0xffffff42],0x0
00446370  JZ 0x00446392
00446372  LEA EBX,[EBP + 0xfffffecc]
00446378  CALL 0x004365b0
0044637d  LEA EAX,[EBP + 0xffffff08]
00446383  MOV EDI,EBX
00446385  CALL 0x004363f0
0044638a  MOV EDI,dword ptr [EBP + 0xffffff4c]
00446390  JMP 0x004463a6
00446392  MOV ECX,dword ptr [EBP + 0xffffff30]
00446398  PUSH ECX
00446399  PUSH EBX
0044639a  PUSH EDI
0044639b  LEA EAX,[EBP + 0xfffffecc]
004463a1  CALL 0x00445cd0
004463a6  CMP byte ptr [EBP + 0xffffff5f],0x0
004463ad  JZ 0x004463ba
004463af  MOV EDX,dword ptr [EBP + 0xffffff50]
004463b5  FLD float ptr [EDX + 0x8]
004463b8  JMP 0x004463c3
004463ba  MOV EAX,dword ptr [EBP + 0xffffff50]
004463c0  FLD float ptr [EAX + 0x4]
004463c3  MOV ECX,EDI
004463c5  FSTP float ptr [EBP + 0xfffffeb8]   ; f32=
004463cb  CALL 0x0044eab0
004463d0  MOV EBX,EAX
004463d2  MOV ECX,dword ptr [EBX + 0xc]
004463d5  MOV ESI,dword ptr [EBX + 0x8]
004463d8  PUSH ECX
004463d9  MOV dword ptr [EBP + 0xffffff04],EBX
004463df  CALL 0x0045bc70
004463e4  MOV ESI,dword ptr [EBP + 0xffffff2c]
004463ea  PUSH EDI
004463eb  MOV ECX,ESI
004463ed  MOV dword ptr [EBP + 0xffffff1c],EAX
004463f3  CALL 0x0044d140
004463f8  CMP dword ptr [ESI + 0x30],0x9
004463fc  MOV dword ptr [EBP + 0xfffffefc],EAX
00446402  MOV byte ptr [EBP + 0xffffff34],0x0
00446409  JNZ 0x00446479
0044640b  FLDZ
0044640d  MOV EDX,dword ptr [EBP + 0xffffff50]
00446413  FCOMP float ptr [EDX + 0x5c]
00446416  FNSTSW AX
00446418  TEST AH,0x5
0044641b  JP 0x00446479
0044641d  MOV EAX,dword ptr [ESI + 0x28]
00446420  PUSH EAX
00446421  CALL 0x0043a940
00446426  MOV ECX,dword ptr [EAX + 0x134]
0044642c  PUSH 0x0
0044642e  PUSH ESI
0044642f  MOV dword ptr [EBP + 0xffffff54],ECX
00446435  CALL 0x0044dbf0
0044643a  MOV dword ptr [EBP + 0xffffff48],EAX
00446440  FILD dword ptr [EBP + 0xffffff48]   ; f32=
00446446  MOV EDX,dword ptr [EBP + 0xffffff50]
0044644c  FIDIV dword ptr [EBP + 0xffffff54]   ; f32=
00446452  FSTP float ptr [EBP + 0xffffff48]   ; f32=
00446458  FILD dword ptr [EBP + 0xfffffefc]   ; f32=
0044645e  FMUL float ptr [EDX + 0x5c]
00446461  FMUL float ptr [EBP + 0xffffff48]   ; f32=
00446467  CALL 0x004f30a0
0044646c  MOV dword ptr [EBP + 0xfffffefc],EAX
00446472  MOV byte ptr [EBP + 0xffffff34],0x1
00446479  MOV EAX,dword ptr [EBP + 0xffffff50]
0044647f  CMP dword ptr [EAX + 0x28],0x0
00446483  JLE 0x004464fe
00446485  MOV ECX,dword ptr [EBP + 0xffffff08]
0044648b  PUSH 0x1
0044648d  MOV ESI,EDI
0044648f  CALL 0x0044e6e0
00446494  PUSH EDI
00446495  MOV ESI,EAX
00446497  CALL 0x0044dff0
0044649c  CMP ESI,EAX
0044649e  JLE 0x004464fe
004464a0  PUSH 0x51f074   ; "spottingBuff"
004464a5  LEA ECX,[EBP + -0x30]
004464a8  CALL 0x00402aa0
004464ad  LEA ECX,[EBP + -0x30]
004464b0  PUSH ECX
004464b1  MOV byte ptr [EBP + -0x4],0x2
004464b5  CALL 0x0043a9b0
004464ba  MOV EDI,dword ptr [EBP + 0xffffff2c]
004464c0  PUSH EAX
004464c1  OR EBX,0xffffffff
004464c4  CALL 0x0044bb10
004464c9  LEA ECX,[EBP + -0x30]
004464cc  MOV BL,AL
004464ce  MOV byte ptr [EBP + -0x4],0x1
004464d2  CALL 0x00402850
004464d7  MOV EDI,dword ptr [EBP + 0xffffff4c]
004464dd  TEST BL,BL
004464df  MOV EBX,dword ptr [EBP + 0xffffff04]
004464e5  JNZ 0x004464fe
004464e7  MOV EDX,dword ptr [EBP + 0xffffff20]
004464ed  MOV dword ptr [EBP + 0xfffffefc],0x0
004464f7  MOV byte ptr [EDX + 0xb4],0x1
004464fe  MOV ESI,dword ptr [EDI + 0x28]
00446501  PUSH ESI
00446502  CALL 0x0043a940
00446507  MOV EAX,dword ptr [EAX + 0x16c]
0044650d  MOV dword ptr [EBP + 0xfffffef0],EAX
00446513  TEST EAX,EAX
00446515  JNS 0x0044652d
00446517  PUSH ESI
00446518  CALL 0x0043a940
0044651d  TEST byte ptr [EAX + 0x19e],0x1
00446524  MOV byte ptr [EBP + 0xffffff35],0x0
0044652b  JZ 0x00446534
0044652d  MOV byte ptr [EBP + 0xffffff35],0x1
00446534  MOV EAX,dword ptr [EBP + 0xfffffed0]
0044653a  SUB EAX,dword ptr [EBP + 0xfffffecc]
00446540  XOR ESI,ESI
00446542  SAR EAX,0x2
00446545  MOV dword ptr [EBP + 0xffffff28],ESI
0044654b  MOV dword ptr [EBP + 0xfffffeec],ESI
00446551  MOV dword ptr [EBP + 0xffffff14],ESI
00446557  MOV dword ptr [EBP + 0xffffff00],ESI
0044655d  MOV dword ptr [EBP + 0xfffffef4],ESI
00446563  MOV dword ptr [EBP + 0xffffff10],ESI
00446569  MOV dword ptr [EBP + 0xffffff0c],ESI
0044656f  TEST EAX,EAX
00446571  JZ 0x0044758b
00446577  JMP 0x00446580
00446580  MOV ECX,dword ptr [EBP + 0xfffffecc]
00446586  MOV EDX,dword ptr [EBP + 0xffffff0c]
0044658c  MOV EAX,dword ptr [ECX + EDX*0x4]
0044658f  MOV ECX,dword ptr [EDI + 0x20]
00446592  TEST EAX,EAX
00446594  JS 0x0044755f
0044659a  MOV EDX,dword ptr [ECX + 0x44]
0044659d  SUB EDX,dword ptr [ECX + 0x40]
004465a0  SAR EDX,0x2
004465a3  CMP EAX,EDX
004465a5  JGE 0x0044755f
004465ab  MOV ECX,dword ptr [ECX + 0x40]
004465ae  MOV ESI,dword ptr [ECX + EAX*0x4]
004465b1  MOV dword ptr [EBP + 0xffffff44],ESI
004465b7  TEST ESI,ESI
004465b9  JZ 0x0044755f
004465bf  MOV EAX,dword ptr [EBP + 0xffffff2c]
004465c5  CMP ESI,EAX
004465c7  SETZ byte ptr [EBP + 0xffffff5f]
004465ce  CMP dword ptr [ESI + 0x30],0x9
004465d2  JNZ 0x004468bb
004465d8  CMP ESI,EAX
004465da  JNZ 0x0044755f
004465e0  MOV EAX,dword ptr [ESI + 0x4c]
004465e3  MOV EDX,dword ptr [ESI + 0x48]
004465e6  MOV dword ptr [EBP + 0xfffffeac],EAX
004465ec  MOV EAX,dword ptr [EDI + 0x24]
004465ef  PUSH EAX
004465f0  PUSH 0x1
004465f2  MOV ECX,ESI
004465f4  MOV dword ptr [EBP + 0xfffffea8],EDX
004465fa  CALL 0x0044f810
004465ff  MOV ESI,dword ptr [ESI + 0x28]
00446602  PUSH ESI
00446603  CALL 0x0043a940
00446608  TEST byte ptr [EAX + 0x199],0x4
0044660f  JNZ 0x00446617
00446611  INC dword ptr [EBP + 0xfffffef4]
00446617  CMP byte ptr [EBP + 0xffffff35],0x0
0044661e  JZ 0x0044755f
00446624  MOV ECX,dword ptr [EDI + 0x28]
00446627  PUSH ECX
00446628  CALL 0x0043a940
0044662d  TEST byte ptr [EAX + 0x19e],0x1
00446634  JZ 0x0044663c
00446636  MOV dword ptr [EBP + 0xfffffef0],ESI
0044663c  MOV EAX,dword ptr [EDI + 0x2c]
0044663f  MOV EDX,dword ptr [EBP + 0xfffffef0]
00446645  MOV ECX,dword ptr [EDI + 0x20]
00446648  PUSH EAX
00446649  PUSH EDX
0044664a  CALL 0x00456b70
0044664f  MOV EBX,dword ptr [EDI + 0x20]
00446652  MOV ECX,EBX
00446654  MOV dword ptr [EBP + 0xffffff48],EAX
0044665a  CALL 0x00456c30
0044665f  MOV EBX,dword ptr [EBX + 0x9c]
00446665  MOV EDX,dword ptr [EBX]
00446667  MOV EDX,dword ptr [EDX + 0x94]
0044666d  MOV ESI,EAX
0044666f  MOV EAX,dword ptr [ESI + 0x24]
00446672  LEA ECX,[EBP + 0xfffffea8]
00446678  PUSH ECX
00446679  PUSH EAX
0044667a  MOV ECX,EBX
0044667c  CALL EDX
0044667e  CMP dword ptr [ESI + 0x30],0x2
00446682  JZ 0x004466ca
00446684  MOV EAX,ESI
00446686  CALL 0x004433d0
0044668b  LEA ECX,[ESI + 0x18]
0044668e  MOV BL,AL
00446690  MOV EAX,dword ptr [ECX]
00446692  MOV EDX,dword ptr [EAX + 0x18]
00446695  MOV dword ptr [ESI + 0x30],0x2
0044669c  CALL EDX
0044669e  TEST AL,AL
004466a0  JZ 0x004466ca
004466a2  MOV EAX,ESI
004466a4  CALL 0x004433d0
004466a9  TEST AL,AL
004466ab  JZ 0x004466bb
004466ad  TEST BL,BL
004466af  JNZ 0x004466ca
004466b1  MOV ECX,dword ptr [ESI + 0x20]
004466b4  MOV EAX,dword ptr [ECX]
004466b6  MOV EDX,dword ptr [EAX + 0x1c]
004466b9  JMP 0x004466c7
004466bb  TEST BL,BL
004466bd  JZ 0x004466ca
004466bf  MOV ECX,dword ptr [ESI + 0x20]
004466c2  MOV EAX,dword ptr [ECX]
004466c4  MOV EDX,dword ptr [EAX + 0x20]
004466c7  PUSH ESI
004466c8  CALL EDX
004466ca  PUSH 0x64
004466cc  CALL 0x00449180
004466d1  MOV EBX,dword ptr [EBP + 0xffffff48]
004466d7  MOV ECX,dword ptr [EBP + 0xffffff30]
004466dd  CALL 0x004314e0
004466e2  FLDZ
004466e4  CMP dword ptr [EAX + 0x90],0x5
004466eb  FSTP float ptr [EAX + 0x10]
004466ee  MOV dword ptr [EAX + 0x8],0xa
004466f5  JC 0x00446708
004466f7  MOV EAX,dword ptr [EAX + 0x80]
004466fd  XOR ECX,ECX
004466ff  OR dword ptr [EAX],0x4
00446702  MOV dword ptr [EBP + 0xfffffec8],ECX
00446708  PUSH 0x51f0a0   ; "phantom"
0044670d  LEA ECX,[EBP + -0x30]
00446710  CALL 0x00402aa0
00446715  LEA EAX,[EBP + -0x30]
00446718  PUSH EAX
00446719  MOV byte ptr [EBP + -0x4],0x3
0044671d  CALL 0x0043a9b0
00446722  MOV ESI,dword ptr [EBP + 0xfffffef0]
00446728  CMP ESI,EAX
0044672a  LEA ECX,[EBP + -0x30]
0044672d  SETZ BL
00446730  MOV byte ptr [EBP + -0x4],0x1
00446734  CALL 0x00402850
00446739  TEST BL,BL
0044673b  JZ 0x0044676f
0044673d  OR ECX,0xffffffff
00446740  OR EDX,ECX
00446742  LEA EAX,[ECX + 0x1e]
00446745  CALL 0x00402ea0
0044674a  OR EAX,0xffffffff
0044674d  LEA ECX,[EAX + 0x1e]
00446750  CALL 0x00402e30
00446755  CMP EAX,0x2
00446758  JL 0x0044755f
0044675e  PUSH 0x0
00446760  MOV EBX,0x1d
00446765  CALL 0x00402b70
0044676a  JMP 0x0044755f
0044676f  PUSH 0x51f0a8   ; "ninja"
00446774  LEA ECX,[EBP + -0x4c]
00446777  CALL 0x00402aa0
0044677c  MOV byte ptr [EBP + -0x4],0x4
00446780  MOV EBX,dword ptr [EBP + 0xffffff58]
00446786  LEA ECX,[EBP + -0x4c]
00446789  OR EBX,0x1
0044678c  PUSH ECX
0044678d  MOV dword ptr [EBP + 0xffffff58],EBX
00446793  CALL 0x0043a9b0
00446798  CMP ESI,EAX
0044679a  JZ 0x00446831
004467a0  PUSH 0x51d294   ; "wraith"
004467a5  LEA ECX,[EBP + -0x68]
004467a8  CALL 0x00402aa0
004467ad  LEA EDX,[EBP + -0x68]
004467b0  MOV dword ptr [EBP + -0x4],0x5
004467b7  OR EBX,0x2
004467ba  PUSH EDX
004467bb  MOV dword ptr [EBP + 0xffffff58],EBX
004467c1  CALL 0x0043a9b0
004467c6  CMP ESI,EAX
004467c8  JZ 0x00446831
004467ca  PUSH 0x51f0b0   ; "bazooka"
004467cf  LEA ECX,[EBP + 0xffffff7c]
004467d5  CALL 0x00402aa0
004467da  LEA EAX,[EBP + 0xffffff7c]
004467e0  MOV dword ptr [EBP + -0x4],0x6
004467e7  OR EBX,0x4
004467ea  PUSH EAX
004467eb  MOV dword ptr [EBP + 0xffffff58],EBX
004467f1  CALL 0x0043a9b0
004467f6  CMP ESI,EAX
004467f8  JZ 0x00446831
004467fa  PUSH 0x51f0b8   ; "chieftain"
004467ff  LEA ECX,[EBP + 0xffffff60]
00446805  CALL 0x00402aa0
0044680a  LEA ECX,[EBP + 0xffffff60]
00446810  MOV dword ptr [EBP + -0x4],0x7
00446817  OR EBX,0x8
0044681a  PUSH ECX
0044681b  MOV dword ptr [EBP + 0xffffff58],EBX
00446821  CALL 0x0043a9b0
00446826  MOV byte ptr [EBP + 0xffffff5f],0x0
0044682d  CMP ESI,EAX
0044682f  JNZ 0x00446838
00446831  MOV byte ptr [EBP + 0xffffff5f],0x1
00446838  TEST BL,0x8
0044683b  JZ 0x00446851
0044683d  AND EBX,0xfffffff7
00446840  LEA ECX,[EBP + 0xffffff60]
00446846  MOV dword ptr [EBP + 0xffffff58],EBX
0044684c  CALL 0x00402850
00446851  TEST BL,0x4
00446854  JZ 0x0044686a
00446856  AND EBX,0xfffffffb
00446859  LEA ECX,[EBP + 0xffffff7c]
0044685f  MOV dword ptr [EBP + 0xffffff58],EBX
00446865  CALL 0x00402850
0044686a  TEST BL,0x2
0044686d  JZ 0x00446880
0044686f  AND EBX,0xfffffffd
00446872  LEA ECX,[EBP + -0x68]
00446875  MOV dword ptr [EBP + 0xffffff58],EBX
0044687b  CALL 0x00402850
00446880  MOV dword ptr [EBP + -0x4],0x1
00446887  TEST BL,0x1
0044688a  JZ 0x0044689d
0044688c  AND EBX,0xfffffffe
0044688f  LEA ECX,[EBP + -0x4c]
00446892  MOV dword ptr [EBP + 0xffffff58],EBX
00446898  CALL 0x00402850
0044689d  CMP byte ptr [EBP + 0xffffff5f],0x0
004468a4  JZ 0x0044755f
004468aa  PUSH 0x0
004468ac  MOV EBX,0x43
004468b1  CALL 0x00402b70
004468b6  JMP 0x0044755f
004468bb  MOV EDX,dword ptr [EBP + 0xffffff20]
004468c1  CMP byte ptr [EDX + 0xb4],0x0
004468c8  JZ 0x0044696d
004468ce  PUSH 0x51f074   ; "spottingBuff"
004468d3  LEA ECX,[EBP + -0x30]
004468d6  CALL 0x00402aa0
004468db  LEA EAX,[EBP + -0x30]
004468de  PUSH EAX
004468df  MOV byte ptr [EBP + -0x4],0x8
004468e3  CALL 0x0043a9b0
004468e8  LEA ECX,[EBP + -0x30]
004468eb  MOV EBX,EAX
004468ed  MOV byte ptr [EBP + -0x4],0x1
004468f1  CALL 0x00402850
004468f6  MOV EAX,dword ptr [EDI + 0x2c]
004468f9  MOV ECX,dword ptr [EDI + 0x20]
004468fc  PUSH EAX
004468fd  PUSH EBX
004468fe  CALL 0x00456b70
00446903  MOV dword ptr [EBP + 0xffffff3c],EAX
00446909  TEST EAX,EAX
0044690b  JS 0x0044755f
00446911  MOV ECX,dword ptr [EDI + 0x20]
00446914  CALL 0x00456c30
00446919  TEST EAX,EAX
0044691b  JZ 0x0044755f
00446921  MOV ECX,dword ptr [EDI + 0x24]
00446924  PUSH EBX
00446925  MOV dword ptr [EAX + 0x58],ECX
00446928  CALL 0x0043a940
0044692d  MOV EAX,dword ptr [EAX + 0x1fc]
00446933  CMP byte ptr [EAX + 0x20],0x0
00446937  JZ 0x00446953
00446939  MOV ECX,dword ptr [EDI + 0x20]
0044693c  MOV EAX,dword ptr [EDI + 0x24]
0044693f  MOV ECX,dword ptr [ECX + 0x9c]
00446945  MOV EDX,dword ptr [ECX]
00446947  PUSH -0x1
00446949  PUSH EAX
0044694a  MOV EAX,dword ptr [EDX + 0xdc]
00446950  PUSH EBX
00446951  CALL EAX
00446953  MOV ECX,dword ptr [EBP + 0xffffff30]
00446959  MOV EDX,dword ptr [EBP + 0xffffff3c]
0044695f  PUSH ECX
00446960  PUSH EDX
00446961  MOV ECX,ESI
00446963  CALL 0x0044bef0
00446968  JMP 0x0044755f
0044696d  MOV EBX,dword ptr [ESI + 0x24]
00446970  MOV ECX,EBX
00446972  MOV EDX,EDI
00446974  CALL 0x0044e840
00446979  TEST AL,AL
0044697b  JZ 0x0044755f
00446981  MOV ECX,dword ptr [EBP + 0xffffff30]
00446987  CALL 0x004314e0
0044698c  MOV EBX,0x1
00446991  MOV dword ptr [EBP + 0xffffff18],EAX
00446997  TEST byte ptr [0x005a31d8],BL
0044699d  JNZ 0x004469d3
0044699f  OR dword ptr [0x005a31d8],EBX
004469a5  PUSH 0x51f0c4   ; "shield"
004469aa  LEA ECX,[EBP + -0x30]
004469ad  MOV byte ptr [EBP + -0x4],0x9
004469b1  CALL 0x00402aa0
004469b6  LEA EAX,[EBP + -0x30]
004469b9  PUSH EAX
004469ba  MOV byte ptr [EBP + -0x4],0xa
004469be  CALL 0x0043a9b0
004469c3  LEA ECX,[EBP + -0x30]
004469c6  MOV [0x005a31d4],EAX
004469cb  CALL 0x00402850
004469d0  MOV byte ptr [EBP + -0x4],BL
004469d3  MOV ECX,dword ptr [0x005a31d4]
004469d9  PUSH ECX
004469da  OR EBX,0xffffffff
004469dd  MOV EDI,ESI
004469df  CALL 0x0044bb10
004469e4  MOV EDX,dword ptr [EBP + 0xffffff50]
004469ea  CMP byte ptr [EDX + 0xb0],0x0
004469f1  MOV byte ptr [EBP + 0xffffff36],AL
004469f7  JZ 0x00446a5a
004469f9  TEST AL,AL
004469fb  JNZ 0x00446a5a
004469fd  MOV EAX,dword ptr [ESI + 0x2c]
00446a00  PUSH EAX
00446a01  MOV EBX,ESI
00446a03  CALL 0x0044c980
00446a08  TEST AL,AL
00446a0a  JZ 0x00446a5a
00446a0c  MOV EAX,dword ptr [EBP + 0xffffff18]
00446a12  CMP dword ptr [EAX + 0x7c],0x5
00446a16  JC 0x00446a26
00446a18  MOV EAX,dword ptr [EAX + 0x6c]
00446a1b  XOR ECX,ECX
00446a1d  OR dword ptr [EAX],0x8
00446a20  MOV dword ptr [EBP + 0xfffffec8],ECX
00446a26  MOV EDX,dword ptr [ESI + 0x2c]
00446a29  OR ECX,0xffffffff
00446a2c  LEA EAX,[ECX + 0x43]
00446a2f  CALL 0x00402ea0
00446a34  MOV ECX,0x1
00446a39  SUB ECX,dword ptr [ESI + 0x2c]
00446a3c  XOR EBX,EBX
00446a3e  TEST ECX,ECX
00446a40  SETG BL
00446a43  PUSH 0x42
00446a45  CALL 0x00402e50
00446a4a  TEST EAX,EAX
00446a4c  JZ 0x00446a5a
00446a4e  PUSH 0x0
00446a50  MOV EBX,0x42
00446a55  CALL 0x00402b70
00446a5a  FLD1
00446a5c  MOV EDX,ESI
00446a5e  FSTP float ptr [EBP + 0xffffff3c]   ; f32=
00446a64  MOV dword ptr [EBP + 0xffffff48],0x0
00446a6e  CALL 0x0044eae0
00446a73  MOV EDI,dword ptr [EBP + 0xffffff4c]
00446a79  TEST AL,AL
00446a7b  JZ 0x00446ac3
00446a7d  MOV EDX,dword ptr [EBP + 0xffffff04]
00446a83  MOV EAX,dword ptr [EDX + 0xc]
00446a86  MOV ESI,dword ptr [EDI + 0x20]
00446a89  PUSH EAX
00446a8a  CALL 0x0045bd10
00446a8f  MOV dword ptr [EBP + 0xffffff48],EAX
00446a95  TEST EAX,EAX
00446a97  JLE 0x00446aa5
00446a99  PUSH 0x0
00446a9b  MOV EBX,0x6
00446aa0  CALL 0x00402b70
00446aa5  CMP byte ptr [EBP + 0xffffff5f],0x0
00446aac  MOV ESI,dword ptr [EBP + 0xffffff44]
00446ab2  JZ 0x00446ac3
00446ab4  MOV EAX,dword ptr [EBP + 0xffffff50]
00446aba  FLD float ptr [EAX + 0x44]
00446abd  FSTP float ptr [EBP + 0xffffff3c]   ; f32=
00446ac3  MOV EBX,dword ptr [EBP + 0xffffff2c]
00446ac9  MOV EDX,dword ptr [EBX + 0x4c]
00446acc  MOV EAX,dword ptr [ESI + 0x48]
00446acf  MOV ECX,dword ptr [EBX + 0x48]
00446ad2  MOV dword ptr [EBP + 0xfffffea4],EDX
00446ad8  MOV dword ptr [EBP + 0xfffffeb0],EAX
00446ade  LEA EDX,[EBP + 0xfffffea0]
00446ae4  PUSH EDX
00446ae5  LEA EAX,[EBP + 0xfffffeb0]
00446aeb  MOV dword ptr [EBP + 0xfffffea0],ECX
00446af1  MOV ECX,dword ptr [ESI + 0x4c]
00446af4  PUSH EAX
00446af5  MOV EAX,EDI
00446af7  MOV dword ptr [EBP + 0xfffffeb4],ECX
00446afd  CALL 0x0044e760
00446b02  FSTP float ptr [EBP + 0xfffffef8]   ; f32=
00446b08  CMP ESI,EBX
00446b0a  JZ 0x00446b35
00446b0c  PUSH ESI
00446b0d  CALL 0x0044d9b0
00446b12  FCOMP float ptr [0x0051f764]
00446b18  FNSTSW AX
00446b1a  TEST AH,0x41
00446b1d  JNZ 0x00446b35
00446b1f  PUSH ESI
00446b20  CALL 0x0044d9b0
00446b25  FLD1
00446b27  FSUBRP
00446b29  FMUL float ptr [EBP + 0xfffffef8]   ; f32=
00446b2f  FSTP float ptr [EBP + 0xfffffef8]   ; f32=
00446b35  FLD1
00446b37  MOV ECX,dword ptr [EBP + 0xffffff50]
00446b3d  FST float ptr [EBP + 0xfffffec0]   ; f32=
00446b43  FLDZ
00446b45  FCOM float ptr [ECX + 0x20]
00446b48  FNSTSW AX
00446b4a  TEST AH,0x5
00446b4d  JP 0x00446b60
00446b4f  MOV EAX,dword ptr [ESI + 0x24]
00446b52  CMP EAX,dword ptr [EBX + 0x24]
00446b55  JZ 0x00446b60
00446b57  FLD float ptr [ECX + 0x20]
00446b5a  FSTP float ptr [EBP + 0xfffffec0]   ; f32=
00446b60  CMP byte ptr [EBP + 0xffffff43],0x0
00446b67  FXCH
00446b69  FSTP float ptr [EBP + 0xffffff38]   ; f32=
00446b6f  JZ 0x00446c55
00446b75  FCOMP float ptr [ECX + 0x34]
00446b78  FNSTSW AX
00446b7a  TEST AH,0x5
00446b7d  JP 0x00446c57
00446b83  PUSH EDI
00446b84  CALL 0x0044e160
00446b89  FMUL double ptr [0x0052c3b8]
00446b8f  MOV ECX,dword ptr [EBP + 0xffffff50]
00446b95  MOV EDX,dword ptr [EBP + 0xffffff0c]
00446b9b  FADD double ptr [0x0052c178]
00446ba1  FMUL float ptr [ECX + 0x34]
00446ba4  XOR ECX,ECX
00446ba6  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446bac  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446bb2  CMP EDX,0x8
00446bb5  JL 0x00446c3c
00446bbb  LEA EAX,[EDX + -0x8]
00446bbe  SHR EAX,0x3
00446bc1  INC EAX
00446bc2  LEA ECX,[EAX*0x8 + 0x0]
00446bc9  DEC EAX
00446bca  FLD ST0
00446bcc  FMUL float ptr [EBP + 0xffffff38]   ; f32=
00446bd2  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446bd8  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446bde  FMUL ST1
00446be0  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446be6  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446bec  FMUL ST1
00446bee  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446bf4  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446bfa  FMUL ST1
00446bfc  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446c02  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446c08  FMUL ST1
00446c0a  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446c10  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446c16  FMUL ST1
00446c18  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446c1e  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446c24  FMUL ST1
00446c26  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446c2c  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446c32  FMUL ST1
00446c34  FSTP float ptr [EBP + 0xffffff38]   ; f32=
00446c3a  JNZ 0x00446bc9
00446c3c  CMP ECX,EDX
00446c3e  JNC 0x00446c55
00446c40  MOV EAX,EDX
00446c42  SUB EAX,ECX
00446c44  DEC EAX
00446c45  FLD ST0
00446c47  FMUL float ptr [EBP + 0xffffff38]   ; f32=
00446c4d  FSTP float ptr [EBP + 0xffffff38]   ; f32=
00446c53  JNZ 0x00446c44
00446c55  FSTP ST0
00446c57  MOV EDX,dword ptr [EBP + 0xffffff50]
00446c5d  CMP byte ptr [EDX + 0x74],0x0
00446c61  MOV dword ptr [EBP + 0xffffff24],0x0
00446c6b  JZ 0x00446d20
00446c71  FLD float ptr [0x0052c158]
00446c77  PUSH ECX
00446c78  FSTP float ptr [ESP]
00446c7b  CALL 0x0044e610
00446c80  TEST AL,AL
00446c82  JZ 0x00446d1a
00446c88  PUSH 0x51f0cc   ; "warrior"
00446c8d  LEA ECX,[EBP + -0x30]
00446c90  MOV dword ptr [EBP + 0xffffff24],0xf4240
00446c9a  CALL 0x00402aa0
00446c9f  LEA EAX,[EBP + -0x30]
00446ca2  MOV byte ptr [EBP + -0x4],0xb
00446ca6  MOV ESI,dword ptr [EDI + 0x28]
00446ca9  PUSH EAX
00446caa  CALL 0x0043a9b0
00446caf  CMP ESI,EAX
00446cb1  LEA ECX,[EBP + -0x30]
00446cb4  SETZ BL
00446cb7  MOV byte ptr [EBP + -0x4],0x1
00446cbb  CALL 0x00402850
00446cc0  TEST BL,BL
00446cc2  JZ 0x00446d1a
00446cc4  MOV ECX,dword ptr [EBP + 0xffffff44]
00446cca  MOV EDX,dword ptr [ECX + 0x24]
00446ccd  OR ECX,0xffffffff
00446cd0  LEA EAX,[ECX + 0x2a]
00446cd3  CALL 0x00402ea0
00446cd8  MOV ECX,dword ptr [0x0059ee20]
00446cde  MOV ESI,dword ptr [0x0059ee1c]
00446ce4  SUB ECX,ESI
00446ce6  MOV EAX,0x38e38e39
00446ceb  IMUL ECX
00446ced  SAR EDX,0x3
00446cf0  MOV EAX,EDX
00446cf2  SHR EAX,0x1f
00446cf5  XOR EBX,EBX
00446cf7  ADD EAX,EDX
00446cf9  JZ 0x00446d1a
00446cfb  LEA ECX,[ESI + 0x4]
00446cfe  MOV EDI,EDI
00446d00  CMP dword ptr [ECX],0x29
00446d03  JNZ 0x00446d06
00446d05  INC EBX
00446d06  ADD ECX,0x24
00446d09  DEC EAX
00446d0a  JNZ 0x00446d00
00446d0c  CMP EBX,0x2
00446d0f  JL 0x00446d1a
00446d11  PUSH EAX
00446d12  LEA EBX,[EAX + 0x29]
00446d15  CALL 0x00402b70
00446d1a  MOV ESI,dword ptr [EBP + 0xffffff44]
00446d20  FLD float ptr [0x0052c158]
00446d26  PUSH ECX
00446d27  FSTP float ptr [ESP]
00446d2a  MOV byte ptr [EBP + 0xffffff37],0x0
00446d31  CALL 0x0044e610
00446d36  TEST AL,AL
00446d38  JNZ 0x00446d50
00446d3a  MOV EDX,dword ptr [EBP + 0xffffff50]
00446d40  MOV EAX,dword ptr [EDX + 0x48]
00446d43  ADD dword ptr [EBP + 0xffffff24],EAX
00446d49  MOV byte ptr [EBP + 0xffffff37],0x1
00446d50  PUSH EDI
00446d51  CALL 0x0044bde0
00446d56  MOV ECX,dword ptr [EDI + 0x28]
00446d59  ADD dword ptr [EBP + 0xffffff24],EAX
00446d5f  PUSH ECX
00446d60  CALL 0x0043a940
00446d65  TEST byte ptr [EAX + 0x19e],0x2
00446d6c  MOV EBX,dword ptr [EBP + 0xffffff44]
00446d72  JZ 0x00446df4
00446d78  MOV ECX,dword ptr [EBX + 0x24]
00446d7b  PUSH EDI
00446d7c  CALL 0x0044cf10
00446d81  MOV ESI,EAX
00446d83  CMP ESI,0x1
00446d86  JG 0x00446d8c
00446d88  XOR EAX,EAX
00446d8a  JMP 0x00446dbd
00446d8c  FLD double ptr [0x0052c168]
00446d92  LEA EDX,[ESI + -0x2]
00446d95  MOV dword ptr [EBP + 0xffffff54],EDX
00446d9b  FILD dword ptr [EBP + 0xffffff54]   ; f32=
00446da1  CALL 0x004f309a
00446da6  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446dac  FLD float ptr [EBP + 0xffffff54]   ; f32=
00446db2  FMUL double ptr [0x0052c1e0]
00446db8  CALL 0x004f30a0
00446dbd  ADD dword ptr [EBP + 0xffffff24],EAX
00446dc3  MOV EAX,dword ptr [EBP + 0xffffff18]
00446dc9  MOV dword ptr [EAX + 0xcc],ESI
00446dcf  CMP ESI,0x1
00446dd2  JLE 0x00446df4
00446dd4  MOV EAX,dword ptr [EBP + 0xffffff20]
00446dda  CMP dword ptr [EAX + 0x90],0x5
00446de1  JC 0x00446df4
00446de3  MOV EAX,dword ptr [EAX + 0x80]
00446de9  XOR ECX,ECX
00446deb  OR dword ptr [EAX],0x10
00446dee  MOV dword ptr [EBP + 0xfffffec8],ECX
00446df4  FLD1
00446df6  MOV ECX,dword ptr [EBP + 0xffffff50]
00446dfc  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446e02  FLDZ
00446e04  FCOMP float ptr [ECX + 0xac]
00446e0a  FNSTSW AX
00446e0c  TEST AH,0x5
00446e0f  JP 0x00446e7b
00446e11  MOV EDX,EBX
00446e13  CALL 0x0044eae0
00446e18  TEST AL,AL
00446e1a  JNZ 0x00446e7b
00446e1c  MOV EDX,dword ptr [EBX + 0x28]
00446e1f  PUSH EDX
00446e20  CALL 0x0043a940
00446e25  TEST byte ptr [EAX + 0x19e],0x8
00446e2c  JNZ 0x00446e7b
00446e2e  MOV EAX,dword ptr [EDI + 0x2c]
00446e31  TEST EAX,EAX
00446e33  JNZ 0x00446e46
00446e35  MOV ECX,dword ptr [EBX + 0x48]
00446e38  MOV EDX,dword ptr [EBX + 0x4c]
00446e3b  MOV dword ptr [EBP + 0xfffffec8],EDX
00446e41  CMP dword ptr [EDI + 0x48],ECX
00446e44  JG 0x00446e5c
00446e46  CMP EAX,0x1
00446e49  JNZ 0x00446e7b
00446e4b  MOV EAX,dword ptr [EBX + 0x48]
00446e4e  MOV ECX,dword ptr [EBX + 0x4c]
00446e51  MOV dword ptr [EBP + 0xfffffec8],ECX
00446e57  CMP dword ptr [EDI + 0x48],EAX
00446e5a  JGE 0x00446e7b
00446e5c  MOV EDX,dword ptr [EBP + 0xffffff50]
00446e62  FLD float ptr [EDX + 0xac]
00446e68  MOV EAX,dword ptr [EBP + 0xffffff20]
00446e6e  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446e74  MOV byte ptr [EAX + 0xb5],0x1
00446e7b  FLD float ptr [EBP + 0xfffffef8]   ; f32=
00446e81  MOV EDX,dword ptr [EDI + 0x28]
00446e84  FMUL float ptr [EBP + 0xfffffeb8]   ; f32=
00446e8a  MOV ECX,dword ptr [EBX + 0x38]
00446e8d  PUSH EDX
00446e8e  MOV dword ptr [EBP + 0xfffffec8],ECX
00446e94  FMUL float ptr [EBP + 0xfffffec0]   ; f32=
00446e9a  FMUL float ptr [EBP + 0xffffff38]   ; f32=
00446ea0  FMUL float ptr [EBP + 0xffffff54]   ; f32=
00446ea6  FMUL float ptr [EBP + 0xffffff3c]   ; f32=
00446eac  FSTP float ptr [EBP + 0xffffff54]   ; f32=
00446eb2  CALL 0x0043a940
00446eb7  FILD dword ptr [EBP + 0xffffff48]   ; f32=
00446ebd  MOV ESI,dword ptr [EAX + 0x160]
00446ec3  FMUL float ptr [EBP + 0xfffffef8]   ; f32=
00446ec9  FMUL float ptr [EBP + 0xffffff38]   ; f32=
00446ecf  FMUL float ptr [EBP + 0xffffff3c]   ; f32=
00446ed5  CALL 0x004f30a0
00446eda  FILD dword ptr [EBP + 0xfffffefc]   ; f32=
00446ee0  PUSH EAX
00446ee1  PUSH ESI
00446ee2  FMUL float ptr [EBP + 0xffffff54]   ; f32=
00446ee8  FIADD dword ptr [EBP + 0xffffff24]   ; f32=
00446eee  CALL 0x004f30a0
00446ef3  PUSH EAX
00446ef4  MOV ECX,EBX
00446ef6  CALL 0x00448a70
00446efb  ADD dword ptr [EBP + 0xffffff28],EAX
00446f01  TEST byte ptr [0x005a31d8],0x2
00446f08  MOV dword ptr [EBP + 0xffffff38],EAX
00446f0e  MOV byte ptr [EBP + 0xfffffebc],0x1
00446f15  JNZ 0x00446f3c
00446f17  OR dword ptr [0x005a31d8],0x2
00446f1e  XOR EAX,EAX
00446f20  PUSH 0x50b240
00446f25  MOV [0x005a1594],EAX
00446f2a  MOV [0x005a1598],EAX
00446f2f  MOV [0x005a159c],EAX
00446f34  CALL 0x004e965d
00446f39  ADD ESP,0x4
00446f3c  MOV ECX,dword ptr [EBP + 0xffffff50]
00446f42  MOV EAX,dword ptr [ECX + 0x64]
00446f45  MOV ECX,dword ptr [ECX + 0x60]
00446f48  PUSH EAX
00446f49  PUSH ECX
00446f4a  CALL 0x004512f0
00446f4f  MOV ECX,dword ptr [0x005a1598]
00446f55  MOV EAX,[0x005a1594]
00446f5a  SUB ECX,EAX
00446f5c  SAR ECX,0x2
00446f5f  XOR EBX,EBX
00446f61  TEST ECX,ECX
00446f63  JZ 0x00446fd0
00446f65  MOV ESI,dword ptr [EAX + EBX*0x4]
00446f68  TEST ESI,ESI
00446f6a  JS 0x00446fbb
00446f6c  CMP byte ptr [EBP + 0xffffff5f],0x0
00446f73  JNZ 0x00446f81
00446f75  MOV EDX,dword ptr [EBP + 0xffffff50]
00446f7b  CMP byte ptr [EDX + 0x70],0x0
00446f7f  JZ 0x00446fbb
00446f81  CMP byte ptr [EBP + 0xffffff36],0x0
00446f88  JNZ 0x00446fbb
00446f8a  MOV EAX,dword ptr [EDI + 0x24]
00446f8d  PUSH EAX
00446f8e  MOV EAX,dword ptr [EBP + 0xffffff44]
00446f94  PUSH ESI
00446f95  PUSH EAX
00446f96  CALL 0x0044b8d0
00446f9b  TEST AL,AL
00446f9d  JZ 0x00446fbb
00446f9f  MOV EAX,dword ptr [EDI + 0x2c]
00446fa2  MOV ECX,dword ptr [EBP + 0xffffff44]
00446fa8  MOV ECX,dword ptr [ECX + 0x24]
00446fab  PUSH EAX
00446fac  PUSH ECX
00446fad  MOV ECX,dword ptr [EBP + 0xffffff30]
00446fb3  PUSH EDI
00446fb4  MOV EDX,ESI
00446fb6  CALL 0x0044cc70
00446fbb  MOV EDX,dword ptr [0x005a1598]
00446fc1  MOV EAX,[0x005a1594]
00446fc6  SUB EDX,EAX
00446fc8  INC EBX
00446fc9  SAR EDX,0x2
00446fcc  CMP EBX,EDX
00446fce  JC 0x00446f65
00446fd0  MOV EAX,dword ptr [EDI + 0x28]
00446fd3  PUSH EAX
00446fd4  CALL 0x0043a940
00446fd9  TEST byte ptr [EAX + 0x19e],0x2
00446fe0  JZ 0x0044711f
00446fe6  PUSH 0xd
00446fe8  PUSH EDI
00446fe9  CALL 0x0044bb70
00446fee  TEST AL,AL
00446ff0  JZ 0x0044711f
00446ff6  TEST byte ptr [0x005a31d8],0x4
00446ffd  JNZ 0x00447024
00446fff  OR dword ptr [0x005a31d8],0x4
00447006  XOR EAX,EAX
00447008  PUSH 0x50b200
0044700d  MOV [0x005a31c4],EAX
00447012  MOV [0x005a31c8],EAX
00447017  MOV [0x005a31cc],EAX
0044701c  CALL 0x004e965d
00447021  ADD ESP,0x4
00447024  MOV EAX,dword ptr [EDI + 0x2c]
00447027  PUSH 0x5a31c4
0044702c  PUSH EAX
0044702d  PUSH EDI
0044702e  CALL 0x0044ca20
00447033  MOV EAX,[0x005a31c4]
00447038  MOV dword ptr [EBP + 0xffffff3c],EAX
0044703e  CMP EAX,dword ptr [0x005a31c8]
00447044  JZ 0x0044711f
0044704a  MOV ECX,dword ptr [EDI + 0x20]
0044704d  MOV dword ptr [EBP + 0xffffff48],ECX
00447053  MOV EDX,dword ptr [EBP + 0xffffff3c]
00447059  MOV EAX,dword ptr [EDX]
0044705b  TEST EAX,EAX
0044705d  JS 0x004470b8
0044705f  MOV ECX,dword ptr [EBP + 0xffffff48]
00447065  MOV EDX,dword ptr [ECX + 0x44]
00447068  SUB EDX,dword ptr [ECX + 0x40]
0044706b  SAR EDX,0x2
0044706e  CMP EAX,EDX
00447070  JGE 0x004470b8
00447072  MOV EDX,dword ptr [ECX + 0x40]
00447075  MOV EBX,dword ptr [EDX + EAX*0x4]
00447078  TEST EBX,EBX
0044707a  JZ 0x004470b8
0044707c  MOV ESI,dword ptr [EBX + 0x28]
0044707f  PUSH ESI
00447080  CALL 0x0043a940
00447085  TEST EAX,EAX
00447087  JZ 0x004470b8
00447089  PUSH ESI
0044708a  CALL 0x0043a940
0044708f  CMP dword ptr [EAX + 0x1fc],0x0
00447096  JZ 0x004470b8
00447098  PUSH ESI
00447099  CALL 0x0043a940
0044709e  MOV EDX,dword ptr [EAX + 0x1fc]
004470a4  MOV EDI,0xd
004470a9  CALL 0x0048d030
004470ae  TEST AL,AL
004470b0  JNZ 0x004470d1
004470b2  MOV EDI,dword ptr [EBP + 0xffffff4c]
004470b8  MOV EAX,dword ptr [EBP + 0xffffff3c]
004470be  ADD EAX,0x4
004470c1  MOV dword ptr [EBP + 0xffffff3c],EAX
004470c7  CMP EAX,dword ptr [0x005a31c8]
004470cd  JNZ 0x00447053
004470cf  JMP 0x0044711f
004470d1  PUSH 0x51f0d4   ; "comboDebuff"
004470d6  LEA ECX,[EBP + -0x30]
004470d9  CALL 0x00402aa0
004470de  MOV EAX,dword ptr [EBP + 0xffffff44]
004470e4  MOV byte ptr [EBP + -0x4],0xc
004470e8  MOV EBX,dword ptr [EBX + 0x2c]
004470eb  MOV EAX,dword ptr [EAX + 0x24]
004470ee  PUSH EBX
004470ef  PUSH EAX
004470f0  LEA ECX,[EBP + -0x30]
004470f3  PUSH ECX
004470f4  CALL 0x0043a9b0
004470f9  MOV EDX,dword ptr [EBP + 0xffffff4c]
004470ff  MOV ECX,dword ptr [EBP + 0xffffff30]
00447105  PUSH EDX
00447106  MOV EDX,EAX
00447108  CALL 0x0044cc70
0044710d  LEA ECX,[EBP + -0x30]
00447110  MOV byte ptr [EBP + -0x4],0x1
00447114  CALL 0x00402850
00447119  MOV EDI,dword ptr [EBP + 0xffffff4c]
0044711f  MOV ESI,dword ptr [EBP + 0xffffff38]
00447125  CMP ESI,0x9c4
0044712b  JL 0x00447158
0044712d  MOV EAX,dword ptr [EDI + 0x28]
00447130  PUSH EAX
00447131  CALL 0x0043a940
00447136  MOV EDX,dword ptr [EAX + 0x1c]
00447139  PUSH 0x5
0044713b  LEA ECX,[EAX + 0xc]
0044713e  PUSH 0x51f0a8   ; "ninja"
00447143  PUSH EDX
00447144  PUSH 0x0
00447146  CALL 0x00401ba0
0044714b  TEST EAX,EAX
0044714d  JNZ 0x00447158
0044714f  PUSH EAX
00447150  LEA EBX,[EAX + 0x17]
00447153  CALL 0x00402b70
00447158  CMP ESI,0x7d0
0044715e  JL 0x0044716c
00447160  PUSH 0x0
00447162  MOV EBX,0x9
00447167  CALL 0x00402b70
0044716c  MOV EAX,dword ptr [EBP + 0xffffff18]
00447172  FLD float ptr [EAX + 0x10]
00447175  FLD1
00447177  FUCOMPP
00447179  FNSTSW AX
0044717b  TEST AH,0x44
0044717e  JP 0x004471c0
00447180  MOV ESI,dword ptr [EBP + 0xffffff44]
00447186  CALL 0x0044dfb0
0044718b  FLDZ
0044718d  FUCOMPP
0044718f  FNSTSW AX
00447191  TEST AH,0x44
00447194  JP 0x004471c0
00447196  MOV ECX,dword ptr [EDI + 0x28]
00447199  PUSH ECX
0044719a  CALL 0x0043a940
0044719f  ADD EAX,0xc
004471a2  PUSH 0x51f0e0   ; "archer"
004471a7  PUSH EAX
004471a8  CALL 0x004019f0
004471ad  ADD ESP,0x8
004471b0  TEST AL,AL
004471b2  JZ 0x004471c0
004471b4  PUSH 0x0
004471b6  MOV EBX,0x15
004471bb  CALL 0x00402b70
004471c0  MOV EDX,dword ptr [EBP + 0xffffff44]
004471c6  MOV ECX,dword ptr [EDI + 0x24]
004471c9  MOV EDX,dword ptr [EDX + 0x24]
004471cc  PUSH 0x8
004471ce  CALL 0x00402f40
004471d3  MOV ECX,dword ptr [0x0059ee1c]
004471d9  LEA EAX,[EAX + EAX*0x8]
004471dc  ADD EAX,EAX
004471de  ADD EAX,EAX
004471e0  INC dword ptr [EAX + ECX*0x1 + 0x10]
004471e4  MOV ECX,dword ptr [0x0059ee1c]
004471ea  LEA EDI,[EAX + ECX*0x1 + 0x14]
004471ee  MOV EAX,0x59ee2c
004471f3  CALL 0x004363f0
004471f8  MOV ECX,dword ptr [0x0059ee20]
004471fe  MOV EDI,dword ptr [0x0059ee1c]
00447204  MOV ESI,dword ptr [EBP + 0xffffff44]
0044720a  MOV EBX,dword ptr [ESI + 0x24]
0044720d  SUB ECX,EDI
0044720f  MOV EAX,0x38e38e39
00447214  IMUL ECX
00447216  SAR EDX,0x3
00447219  MOV EAX,EDX
0044721b  SHR EAX,0x1f
0044721e  ADD EAX,EDX
00447220  MOV dword ptr [EBP + 0xffffff48],0x0
0044722a  JZ 0x00447261
0044722c  MOV ECX,dword ptr [EBP + 0xffffff48]
00447232  ADD EDI,0x8
00447235  MOV EDX,0x8
0044723a  LEA EBX,[EBX]
00447240  CMP dword ptr [EDI + -0x4],EDX
00447243  JNZ 0x0044724e
00447245  TEST EBX,EBX
00447247  JS 0x0044724d
00447249  CMP EBX,dword ptr [EDI]
0044724b  JNZ 0x0044724e
0044724d  INC ECX
0044724e  ADD EDI,0x24
00447251  DEC EAX
00447252  JNZ 0x00447240
00447254  CMP ECX,0x3
00447257  JL 0x00447261
00447259  PUSH EAX
0044725a  MOV EBX,EDX
0044725c  CALL 0x00402b70
00447261  CMP byte ptr [EBP + 0xffffff37],0x0
00447268  JZ 0x004472a5
0044726a  CMP dword ptr [EBP + 0xffffff38],0x0
00447271  JLE 0x004472a5
00447273  PUSH 0x51f0e8   ; "axethrower"
00447278  LEA ECX,[EBP + -0x30]
0044727b  CALL 0x00402aa0
00447280  MOV EDX,dword ptr [EBP + 0xffffff4c]
00447286  LEA EAX,[EBP + -0x30]
00447289  MOV byte ptr [EBP + -0x4],0xd
0044728d  OR dword ptr [EBP + 0xffffff58],0x10
00447294  MOV EDI,dword ptr [EDX + 0x28]
00447297  PUSH EAX
00447298  CALL 0x0043a9b0
0044729d  CMP EDI,EAX
0044729f  JNZ 0x004472a5
004472a1  MOV BL,0x1
004472a3  JMP 0x004472a7
004472a5  XOR BL,BL
004472a7  MOV dword ptr [EBP + -0x4],0x1
004472ae  TEST byte ptr [EBP + 0xffffff58],0x10
004472b5  JZ 0x004472d1
004472b7  AND dword ptr [EBP + 0xffffff58],0xffffffef
004472be  CMP dword ptr [EBP + -0x1c],0x10
004472c2  JC 0x004472d1
004472c4  MOV ECX,dword ptr [EBP + -0x30]
004472c7  PUSH ECX
004472c8  CALL dword ptr [0x0050e4ac]
004472ce  ADD ESP,0x4
004472d1  TEST BL,BL
004472d3  JZ 0x0044734a
004472d5  MOV EDX,dword ptr [ESI + 0x24]
004472d8  PUSH 0x2a
004472da  OR ECX,0xffffffff
004472dd  CALL 0x00402f40
004472e2  MOV ECX,dword ptr [0x0059ee1c]
004472e8  LEA EAX,[EAX + EAX*0x8]
004472eb  ADD EAX,EAX
004472ed  ADD EAX,EAX
004472ef  INC dword ptr [EAX + ECX*0x1 + 0x10]
004472f3  MOV EDX,dword ptr [0x0059ee1c]
004472f9  LEA EDI,[EAX + EDX*0x1 + 0x14]
004472fd  MOV EAX,0x59ee2c
00447302  CALL 0x004363f0
00447307  MOV ECX,dword ptr [0x0059ee20]
0044730d  MOV EDI,dword ptr [0x0059ee1c]
00447313  SUB ECX,EDI
00447315  MOV EAX,0x38e38e39
0044731a  IMUL ECX
0044731c  SAR EDX,0x3
0044731f  MOV EAX,EDX
00447321  SHR EAX,0x1f
00447324  XOR EBX,EBX
00447326  ADD EAX,EDX
00447328  JZ 0x0044734a
0044732a  ADD EDI,0x4
0044732d  LEA ECX,[ECX]
00447330  CMP dword ptr [EDI],0x2a
00447333  JNZ 0x00447336
00447335  INC EBX
00447336  ADD EDI,0x24
00447339  DEC EAX
0044733a  JNZ 0x00447330
0044733c  CMP EBX,0x3
0044733f  JL 0x0044734a
00447341  PUSH EAX
00447342  LEA EBX,[EAX + 0x2a]
00447345  CALL 0x00402b70
0044734a  MOV EDI,dword ptr [ESI + 0x28]
0044734d  PUSH EDI
0044734e  CALL 0x0043a940
00447353  TEST byte ptr [EAX + 0x199],0x4
0044735a  JNZ 0x00447377
0044735c  PUSH EDI
0044735d  CALL 0x0043a940
00447362  TEST byte ptr [EAX + 0x19e],0x8
00447369  JNZ 0x00447377
0044736b  MOV EAX,dword ptr [EBP + 0xffffff38]
00447371  ADD dword ptr [EBP + 0xfffffeec],EAX
00447377  CMP dword ptr [EBP + 0xffffff38],0x0
0044737e  JLE 0x004473af
00447380  MOV ECX,dword ptr [EBP + 0xffffff50]
00447386  INC dword ptr [EBP + 0xffffff14]
0044738c  CMP dword ptr [ECX + 0x18],0x0
00447390  MOV ECX,dword ptr [EBP + 0xffffff2c]
00447396  MOV EDI,dword ptr [EBP + 0xffffff4c]
0044739c  SETG DL
0044739f  MOVZX EAX,DL
004473a2  PUSH EAX
004473a3  PUSH ECX
004473a4  CALL 0x00450a60
004473a9  MOV ESI,dword ptr [EBP + 0xffffff44]
004473af  MOV EDX,dword ptr [EBP + 0xffffff50]
004473b5  CMP byte ptr [EDX + 0x26],0x0
004473b9  JZ 0x0044743c
004473bf  CMP byte ptr [EBP + 0xffffff5f],0x0
004473c6  JZ 0x0044743c
004473c8  PUSH 0x51f074   ; "spottingBuff"
004473cd  LEA ECX,[EBP + -0x30]
004473d0  CALL 0x00402aa0
004473d5  LEA EAX,[EBP + -0x30]
004473d8  PUSH EAX
004473d9  MOV byte ptr [EBP + -0x4],0xe
004473dd  CALL 0x0043a9b0
004473e2  MOV EBX,EAX
004473e4  TEST EBX,EBX
004473e6  JS 0x00447430
004473e8  CMP dword ptr [ESI + 0x50],0x0
004473ec  JZ 0x00447430
004473ee  MOV ECX,dword ptr [ESI + 0x50]
004473f1  MOV EDX,dword ptr [ECX]
004473f3  MOV EAX,dword ptr [EDX + 0x48]
004473f6  XOR EDI,EDI
004473f8  CALL EAX
004473fa  TEST EAX,EAX
004473fc  JLE 0x00447430
004473fe  MOV EDI,EDI
00447400  MOV ECX,dword ptr [ESI + 0x50]
00447403  MOV EDX,dword ptr [ECX]
00447405  MOV EAX,dword ptr [EDX + 0x4c]
00447408  PUSH EDI
00447409  CALL EAX
0044740b  TEST EAX,EAX
0044740d  JZ 0x00447414
0044740f  CMP dword ptr [EAX + 0x28],EBX
00447412  JZ 0x00447425
00447414  MOV ECX,dword ptr [ESI + 0x50]
00447417  MOV EDX,dword ptr [ECX]
00447419  MOV EAX,dword ptr [EDX + 0x48]
0044741c  INC EDI
0044741d  CALL EAX
0044741f  CMP EDI,EAX
00447421  JL 0x00447400
00447423  JMP 0x00447430
00447425  MOV EAX,dword ptr [EAX + 0x24]
00447428  PUSH EAX
00447429  MOV EAX,ESI
0044742b  CALL 0x0044c630
00447430  LEA ECX,[EBP + -0x30]
00447433  MOV byte ptr [EBP + -0x4],0x1
00447437  CALL 0x00402850
0044743c  MOV EBX,0x9
00447441  CMP dword ptr [ESI + 0x30],EBX
00447444  JNZ 0x00447477
00447446  MOV ECX,dword ptr [ESI + 0x28]
00447449  PUSH ECX
0044744a  CALL 0x0043a940
0044744f  TEST byte ptr [EAX + 0x199],0x10
00447456  JZ 0x00447477
00447458  MOV EDX,dword ptr [EBP + 0xffffff4c]
0044745e  MOV EAX,dword ptr [EDX + 0x24]
00447461  PUSH EAX
00447462  PUSH 0x0
00447464  MOV ECX,ESI
00447466  CALL 0x0044f810
0044746b  MOV EDI,dword ptr [EBP + 0xffffff18]
00447471  MOV byte ptr [EDI + 0x34],0x1
00447475  JMP 0x0044747d
00447477  MOV EDI,dword ptr [EBP + 0xffffff18]
0044747d  PUSH ESI
0044747e  CALL 0x0044dad0
00447483  FSTP float ptr [EBP + 0xffffff48]   ; f32=
00447489  FLDZ
0044748b  FLD float ptr [EBP + 0xffffff48]   ; f32=
00447491  FCOM
00447493  FNSTSW AX
00447495  FSTP ST1
00447497  TEST AH,0x41
0044749a  JNZ 0x004474af
0044749c  FIMUL dword ptr [EBP + 0xffffff38]   ; f32=
004474a2  CALL 0x004f30a0
004474a7  ADD dword ptr [EBP + 0xffffff10],EAX
004474ad  JMP 0x004474b1
004474af  FSTP ST0
004474b1  MOV EDX,ESI
004474b3  CALL 0x0044eae0
004474b8  TEST AL,AL
004474ba  JZ 0x004474f6
004474bc  MOV EAX,dword ptr [EBP + 0xffffff4c]
004474c2  MOV ECX,dword ptr [EAX + 0x20]
004474c5  MOV ECX,dword ptr [ECX + 0x9c]
004474cb  MOV EAX,dword ptr [ESI + 0x2c]
004474ce  MOV EDX,dword ptr [ECX]
004474d0  PUSH EAX
004474d1  MOV EAX,dword ptr [EDX + 0xd4]
004474d7  CALL EAX
004474d9  FSTP float ptr [EBP + 0xffffff48]   ; f32=
004474df  FILD dword ptr [EBP + 0xffffff38]   ; f32=
004474e5  FMUL float ptr [EBP + 0xffffff48]   ; f32=
004474eb  CALL 0x004f30a0
004474f0  ADD dword ptr [EBP + 0xffffff10],EAX
004474f6  MOV EAX,dword ptr [ESI + 0x38]
004474f9  SUB EAX,dword ptr [EBP + 0xfffffec8]
004474ff  MOV dword ptr [EDI + 0x28],EAX
00447502  MOV AL,byte ptr [EBP + 0xffffff43]
00447508  MOV byte ptr [EDI + 0x68],AL
0044750b  TEST AL,AL
0044750d  JZ 0x0044753c
0044750f  MOV EAX,dword ptr [EBP + 0xffffff0c]
00447515  MOV ECX,dword ptr [EBP + 0xfffffedc]
0044751b  LEA EAX,[EAX + EAX*0x4]
0044751e  ADD EAX,EAX
00447520  ADD EAX,EAX
00447522  MOV EDX,dword ptr [ECX + EAX*0x1 + 0xc]
00447526  MOV dword ptr [EDI + 0xbc],EDX
0044752c  MOV ECX,dword ptr [EBP + 0xfffffedc]
00447532  MOV EDX,dword ptr [ECX + EAX*0x1 + 0x10]
00447536  MOV dword ptr [EDI + 0xc0],EDX
0044753c  CMP dword ptr [ESI + 0x30],EBX
0044753f  JNZ 0x00447559
00447541  MOV EAX,[0x005a08e0]
00447546  MOV EAX,dword ptr [EAX + 0xc]
00447549  INC dword ptr [EBP + 0xffffff00]
0044754f  IMUL EAX,dword ptr [EBP + 0xffffff1c]
00447556  MOV dword ptr [EDI + 0x2c],EAX
00447559  MOV EDI,dword ptr [EBP + 0xffffff4c]
0044755f  MOV ECX,dword ptr [EBP + 0xfffffed0]
00447565  SUB ECX,dword ptr [EBP + 0xfffffecc]
0044756b  MOV EAX,dword ptr [EBP + 0xffffff0c]
00447571  INC EAX
00447572  SAR ECX,0x2
00447575  MOV dword ptr [EBP + 0xffffff0c],EAX
0044757b  CMP EAX,ECX
0044757d  JC 0x00446580
00447583  MOV EBX,dword ptr [EBP + 0xffffff04]
00447589  XOR ESI,ESI
0044758b  CMP byte ptr [EBP + 0xffffff42],0x0
00447592  JNZ 0x0044759b
00447594  MOV EAX,EDI
00447596  CALL 0x0044fd00
0044759b  MOV dword ptr [EBP + 0xffffff3c],ESI
004475a1  CMP dword ptr [EBP + 0xffffff28],ESI
004475a7  JLE 0x00447675
004475ad  MOV ECX,dword ptr [0x0059edbc]
004475b3  CMP ECX,ESI
004475b5  JZ 0x00447611
004475b7  CMP byte ptr [0x005a0958],0x0
004475be  JZ 0x00447611
004475c0  MOV EDX,dword ptr [ECX + 0x118]
004475c6  FLD float ptr [0x0052c158]
004475cc  XOR EAX,EAX
004475ce  CMP dword ptr [EDX + 0x28],ESI
004475d1  MOV EDX,dword ptr [ECX + 0x128]
004475d7  SETZ AL
004475da  PUSH ECX
004475db  FSTP float ptr [ESP]
004475de  PUSH EDX
004475df  MOV EDI,EAX
004475e1  CALL 0x00480f00
004475e6  FLD float ptr [0x0052c158]
004475ec  MOV ECX,dword ptr [0x0059edbc]
004475f2  MOV EAX,dword ptr [ECX + 0x118]
004475f8  MOV EDX,dword ptr [ECX + 0x12c]
004475fe  MOV EDI,dword ptr [EAX + 0x28]
00447601  PUSH ECX
00447602  FSTP float ptr [ESP]
00447605  PUSH EDX
00447606  CALL 0x00480f00
0044760b  MOV EDI,dword ptr [EBP + 0xffffff4c]
00447611  MOV EAX,dword ptr [EDI + 0x20]
00447614  CMP EAX,ESI
00447616  JZ 0x00447675
00447618  CALL 0x0045a780
0044761d  TEST AL,AL
0044761f  JZ 0x00447675
00447621  MOV EAX,[0x005a08e0]
00447626  CMP EAX,ESI
00447628  JZ 0x00447675
0044762a  MOV EAX,dword ptr [EAX + 0x8]
0044762d  IMUL EAX,dword ptr [EBP + 0xffffff1c]
00447634  MOV ECX,dword ptr [EBX + 0x14]
00447637  ADD ECX,EAX
00447639  MOV dword ptr [EBX + 0x14],ECX
0044763c  MOV ECX,dword ptr [0x0059edbc]
00447642  MOV dword ptr [EBP + 0xffffff3c],EAX
00447648  CMP ECX,ESI
0044764a  JZ 0x00447675
0044764c  CMP EAX,ESI
0044764e  JZ 0x00447675
00447650  MOV EAX,dword ptr [ECX + 0x118]
00447656  FLD float ptr [0x0052c158]
0044765c  MOV EDX,dword ptr [ECX + 0x12c]
00447662  MOV EDI,dword ptr [EAX + 0x28]
00447665  PUSH ECX
00447666  FSTP float ptr [ESP]
00447669  PUSH EDX
0044766a  CALL 0x00480f00
0044766f  MOV EDI,dword ptr [EBP + 0xffffff4c]
00447675  FLDZ
00447677  MOV EBX,dword ptr [EBP + 0xffffff50]
0044767d  FCOMP float ptr [EBX + 0x40]
00447680  XOR ESI,ESI
00447682  FNSTSW AX
00447684  TEST AH,0x5
00447687  JP 0x004476da
00447689  PUSH EDI
0044768a  CALL 0x0044e260
0044768f  FILD dword ptr [EBP + 0xfffffeec]   ; f32=
00447695  FMUL float ptr [EBX + 0x40]
00447698  FMULP
0044769a  CALL 0x004f30a0
0044769f  MOV dword ptr [EBP + 0xffffff1c],EAX
004476a5  MOV EAX,dword ptr [EDI + 0x28]
004476a8  PUSH EAX
004476a9  CALL 0x0043a940
004476ae  TEST byte ptr [EAX + 0x199],0x8
004476b5  JZ 0x004476d4
004476b7  MOV ECX,dword ptr [EBP + 0xfffffef4]
004476bd  MOV EAX,dword ptr [EBP + 0xffffff4c]
004476c3  LEA EDI,[EBP + 0xffffff1c]
004476c9  CALL 0x00450d40
004476ce  MOV EDI,dword ptr [EBP + 0xffffff4c]
004476d4  MOV ESI,dword ptr [EBP + 0xffffff1c]
004476da  SUB ESI,dword ptr [EBP + 0xffffff10]
004476e0  MOV EBX,dword ptr [EBP + 0xffffff20]
004476e6  JNS 0x00447702
004476e8  MOV EAX,dword ptr [EDI + 0x38]
004476eb  CMP EAX,0x64
004476ee  JL 0x00447734
004476f0  MOV ECX,0x64
004476f5  SUB ECX,EAX
004476f7  CMP ECX,ESI
004476f9  JLE 0x00447702
004476fb  MOV ESI,0x64
00447700  SUB ESI,EAX
00447702  TEST ESI,ESI
00447704  JLE 0x00447713
00447706  PUSH ESI
00447707  MOV EAX,EDI
00447709  CALL 0x004490e0
0044770e  ADD dword ptr [EBX + 0x28],EAX
00447711  JMP 0x00447734
00447713  JNS 0x00447734
00447715  MOV EDX,dword ptr [EDI + 0x28]
00447718  PUSH EDX
00447719  CALL 0x0043a940
0044771e  MOV EAX,dword ptr [EAX + 0x160]
00447724  PUSH 0x0
00447726  PUSH EAX
00447727  NEG ESI
00447729  PUSH ESI
0044772a  MOV ECX,EDI
0044772c  CALL 0x00448a70
00447731  SUB dword ptr [EBX + 0x28],EAX
00447734  CMP dword ptr [EBP + 0xffffff14],0x1
0044773b  JL 0x0044777d
0044773d  PUSH 0xb
0044773f  PUSH 0x51f0f4   ; "tf2a-sniper"
00447744  LEA ECX,[EBP + -0x30]
00447747  MOV dword ptr [EBP + -0x1c],0xf
0044774e  MOV dword ptr [EBP + -0x20],0x0
00447755  MOV byte ptr [EBP + -0x30],0x0
00447759  CALL 0x004029a0
0044775e  LEA EAX,[EBP + -0x30]
00447761  MOV byte ptr [EBP + -0x4],0xf
00447765  OR dword ptr [EBP + 0xffffff58],0x20
0044776c  MOV ESI,dword ptr [EDI + 0x28]
0044776f  PUSH EAX
00447770  CALL 0x0043a9b0
00447775  CMP ESI,EAX
00447777  JNZ 0x0044777d
00447779  MOV BL,0x1
0044777b  JMP 0x0044777f
0044777d  XOR BL,BL
0044777f  MOV dword ptr [EBP + -0x4],0x1
00447786  TEST byte ptr [EBP + 0xffffff58],0x20
0044778d  JZ 0x004477a9
0044778f  AND dword ptr [EBP + 0xffffff58],0xffffffdf
00447796  CMP dword ptr [EBP + -0x1c],0x10
0044779a  JC 0x004477a9
0044779c  MOV ECX,dword ptr [EBP + -0x30]
0044779f  PUSH ECX
004477a0  CALL dword ptr [0x0050e4ac]
004477a6  ADD ESP,0x4
004477a9  TEST BL,BL
004477ab  JZ 0x004477d3
004477ad  MOV ECX,dword ptr [EBP + 0xffffff08]
004477b3  PUSH 0x1
004477b5  MOV ESI,EDI
004477b7  CALL 0x0044e6e0
004477bc  MOV EDX,dword ptr [0x005a08c8]
004477c2  DEC EDX
004477c3  CMP EAX,EDX
004477c5  JNZ 0x004477d3
004477c7  PUSH 0x0
004477c9  MOV EBX,0x32
004477ce  CALL 0x00402b70
004477d3  CMP dword ptr [EBP + 0xffffff14],0x3
004477da  JL 0x004479ca
004477e0  MOV EAX,dword ptr [EDI + 0x28]
004477e3  PUSH EAX
004477e4  CALL 0x0043a940
004477e9  MOV EDX,dword ptr [EAX + 0x1c]
004477ec  PUSH 0x6
004477ee  LEA ECX,[EAX + 0xc]
004477f1  PUSH 0x51f100   ; "wizard"
004477f6  PUSH EDX
004477f7  PUSH 0x0
004477f9  CALL 0x00401ba0
004477fe  TEST EAX,EAX
00447800  JNZ 0x0044783a
00447802  PUSH 0x51f108   ; "scroll"
00447807  LEA ECX,[EBP + -0x4c]
0044780a  CALL 0x00402aa0
0044780f  LEA EAX,[EBP + -0x4c]
00447812  MOV byte ptr [EBP + -0x4],0x10
00447816  OR dword ptr [EBP + 0xffffff58],0x40
0044781d  PUSH EAX
0044781e  CALL 0x0043a9b0
00447823  PUSH EAX
00447824  OR EBX,0xffffffff
00447827  CALL 0x0044bb10
0044782c  MOV EDI,dword ptr [EBP + 0xffffff4c]
00447832  TEST AL,AL
00447834  JZ 0x0044783a
00447836  MOV BL,0x1
00447838  JMP 0x0044783c
0044783a  XOR BL,BL
0044783c  MOV dword ptr [EBP + -0x4],0x1
00447843  TEST byte ptr [EBP + 0xffffff58],0x40
0044784a  JZ 0x0044785b
0044784c  AND dword ptr [EBP + 0xffffff58],0xffffffbf
00447853  LEA ECX,[EBP + -0x4c]
00447856  CALL 0x00402850
0044785b  TEST BL,BL
0044785d  JZ 0x00447869
0044785f  MOV EBX,0x16
00447864  JMP 0x00447926
00447869  MOV ECX,dword ptr [EDI + 0x28]
0044786c  PUSH ECX
0044786d  CALL 0x0043a940
00447872  ADD EAX,0xc
00447875  PUSH 0x51f110   ; "gunner"
0044787a  PUSH EAX
0044787b  CALL 0x004019f0
00447880  ADD ESP,0x8
00447883  TEST AL,AL
00447885  JZ 0x00447891
00447887  MOV EBX,0x23
0044788c  JMP 0x00447926
00447891  MOV EDX,dword ptr [EDI + 0x28]
00447894  PUSH EDX
00447895  CALL 0x0043a940
0044789a  ADD EAX,0xc
0044789d  PUSH 0x51f118   ; "voidmonk"
004478a2  PUSH EAX
004478a3  CALL 0x004019f0
004478a8  ADD ESP,0x8
004478ab  TEST AL,AL
004478ad  JZ 0x004478b6
004478af  MOV EBX,0x1c
004478b4  JMP 0x00447926
004478b6  PUSH 0x51f124   ; "tf2a-heavy"
004478bb  LEA ECX,[EBP + -0x4c]
004478be  CALL 0x00402aa0
004478c3  LEA EAX,[EBP + -0x4c]
004478c6  MOV byte ptr [EBP + -0x4],0x11
004478ca  MOV ESI,dword ptr [EDI + 0x28]
004478cd  PUSH EAX
004478ce  CALL 0x0043a9b0
004478d3  CMP ESI,EAX
004478d5  LEA ECX,[EBP + -0x4c]
004478d8  SETZ BL
004478db  MOV byte ptr [EBP + -0x4],0x1
004478df  CALL 0x00402850
004478e4  TEST BL,BL
004478e6  JZ 0x004478ef
004478e8  MOV EBX,0x33
004478ed  JMP 0x00447926
004478ef  PUSH 0x51f130   ; "sh-sword"
004478f4  LEA ECX,[EBP + -0x4c]
004478f7  CALL 0x00402aa0
004478fc  LEA ECX,[EBP + -0x4c]
004478ff  MOV byte ptr [EBP + -0x4],0x12
00447903  MOV ESI,dword ptr [EDI + 0x28]
00447906  PUSH ECX
00447907  CALL 0x0043a9b0
0044790c  CMP ESI,EAX
0044790e  LEA ECX,[EBP + -0x4c]
00447911  SETZ BL
00447914  MOV byte ptr [EBP + -0x4],0x1
00447918  CALL 0x00402850
0044791d  TEST BL,BL
0044791f  JZ 0x0044792d
00447921  MOV EBX,0x40
00447926  PUSH 0x0
00447928  CALL 0x00402b70
0044792d  MOV ESI,dword ptr [EBP + 0xffffff14]
00447933  CMP ESI,0x4
00447936  JL 0x00447962
00447938  MOV EDX,dword ptr [EDI + 0x28]
0044793b  PUSH EDX
0044793c  CALL 0x0043a940
00447941  ADD EAX,0xc
00447944  PUSH 0x51f13c   ; "grenadier"
00447949  PUSH EAX
0044794a  CALL 0x004019f0
0044794f  ADD ESP,0x8
00447952  TEST AL,AL
00447954  JZ 0x00447962
00447956  PUSH 0x0
00447958  MOV EBX,0x24
0044795d  CALL 0x00402b70
00447962  CMP ESI,0x5
00447965  JL 0x00447996
00447967  PUSH 0x51f0b8   ; "chieftain"
0044796c  LEA ECX,[EBP + -0x4c]
0044796f  CALL 0x00402aa0
00447974  LEA EAX,[EBP + -0x4c]
00447977  MOV byte ptr [EBP + -0x4],0x13
0044797b  OR dword ptr [EBP + 0xffffff58],0x80
00447985  MOV ESI,dword ptr [EDI + 0x28]
00447988  PUSH EAX
00447989  CALL 0x0043a9b0
0044798e  CMP ESI,EAX
00447990  JNZ 0x00447996
00447992  MOV BL,0x1
00447994  JMP 0x00447998
00447996  XOR BL,BL
00447998  MOV dword ptr [EBP + -0x4],0x1
0044799f  TEST byte ptr [EBP + 0xffffff58],0x80
004479a6  JZ 0x004479ba
004479a8  AND dword ptr [EBP + 0xffffff58],0xffffff7f
004479b2  LEA ECX,[EBP + -0x4c]
004479b5  CALL 0x00402850
004479ba  TEST BL,BL
004479bc  JZ 0x004479ca
004479be  PUSH 0x0
004479c0  MOV EBX,0x2d
004479c5  CALL 0x00402b70
004479ca  CMP dword ptr [EBP + 0xffffff00],0x2
004479d1  JL 0x00447a16
004479d3  PUSH 0x9
004479d5  PUSH 0x51f148   ; "tf2a-pyro"
004479da  LEA ECX,[EBP + -0x30]
004479dd  MOV dword ptr [EBP + -0x1c],0xf
004479e4  MOV dword ptr [EBP + -0x20],0x0
004479eb  MOV byte ptr [EBP + -0x30],0x0
004479ef  CALL 0x004029a0
004479f4  LEA ECX,[EBP + -0x30]
004479f7  MOV byte ptr [EBP + -0x4],0x14
004479fb  OR dword ptr [EBP + 0xffffff58],0x100
00447a05  MOV ESI,dword ptr [EDI + 0x28]
00447a08  PUSH ECX
00447a09  CALL 0x0043a9b0
00447a0e  CMP ESI,EAX
00447a10  JNZ 0x00447a16
00447a12  MOV BL,0x1
00447a14  JMP 0x00447a18
00447a16  XOR BL,BL
00447a18  MOV dword ptr [EBP + -0x4],0x1
00447a1f  TEST dword ptr [EBP + 0xffffff58],0x100
00447a29  JZ 0x00447a4c
00447a2b  AND dword ptr [EBP + 0xffffff58],0xfffffeff
00447a35  CMP dword ptr [EBP + -0x1c],0x10
00447a39  JC 0x00447a4c
00447a3b  MOV EDX,dword ptr [EBP + -0x30]
00447a3e  MOV ESI,dword ptr [0x0050e4ac]
00447a44  PUSH EDX
00447a45  CALL ESI
00447a47  ADD ESP,0x4
00447a4a  JMP 0x00447a52
00447a4c  MOV ESI,dword ptr [0x0050e4ac]
00447a52  TEST BL,BL
00447a54  JZ 0x00447a62
00447a56  PUSH 0x0
00447a58  MOV EBX,0x34
00447a5d  CALL 0x00402b70
00447a62  CMP dword ptr [EBP + 0xffffff00],0x3
00447a69  JL 0x00447a96
00447a6b  MOV EAX,dword ptr [EDI + 0x28]
00447a6e  PUSH EAX
00447a6f  CALL 0x0043a940
00447a74  MOV EDX,dword ptr [EAX + 0x1c]
00447a77  PUSH 0x7
00447a79  LEA ECX,[EAX + 0xc]
00447a7c  PUSH 0x51f0b0   ; "bazooka"
00447a81  PUSH EDX
00447a82  PUSH 0x0
00447a84  CALL 0x00401ba0
00447a89  TEST EAX,EAX
00447a8b  JNZ 0x00447a96
00447a8d  PUSH EAX
00447a8e  LEA EBX,[EAX + 0x26]
00447a91  CALL 0x00402b70
00447a96  CMP byte ptr [EBP + 0xffffff34],0x0
00447a9d  JZ 0x00447ada
00447a9f  CMP dword ptr [EBP + 0xffffff28],0x3e8
00447aa9  JL 0x00447ada
00447aab  PUSH 0x51f154   ; "witch"
00447ab0  LEA ECX,[EBP + -0x30]
00447ab3  CALL 0x00402aa0
00447ab8  LEA EAX,[EBP + -0x30]
00447abb  MOV byte ptr [EBP + -0x4],0x15
00447abf  OR dword ptr [EBP + 0xffffff58],0x200
00447ac9  MOV EBX,dword ptr [EDI + 0x28]
00447acc  PUSH EAX
00447acd  CALL 0x0043a9b0
00447ad2  CMP EBX,EAX
00447ad4  JNZ 0x00447ada
00447ad6  MOV BL,0x1
00447ad8  JMP 0x00447adc
00447ada  XOR BL,BL
00447adc  MOV dword ptr [EBP + -0x4],0x1
00447ae3  TEST dword ptr [EBP + 0xffffff58],0x200
00447aed  JZ 0x00447afe
00447aef  CMP dword ptr [EBP + -0x1c],0x10
00447af3  JC 0x00447afe
00447af5  MOV ECX,dword ptr [EBP + -0x30]
00447af8  PUSH ECX
00447af9  CALL ESI
00447afb  ADD ESP,0x4
00447afe  TEST BL,BL
00447b00  JZ 0x00447b0e
00447b02  PUSH 0x0
00447b04  MOV EBX,0x2b
00447b09  CALL 0x00402b70
00447b0e  MOV EDX,dword ptr [EBP + 0xfffffebc]
00447b14  PUSH 0x1
00447b16  PUSH EDX
00447b17  MOV EBX,EDI
00447b19  CALL 0x0044e890
00447b1e  MOV EAX,dword ptr [EBP + 0xffffff3c]
00447b24  MOV ECX,dword ptr [EBP + 0xffffff20]
00447b2a  MOV dword ptr [ECX + 0x2c],EAX
00447b2d  MOV EAX,dword ptr [EBP + 0xfffffedc]
00447b33  XOR EDI,EDI
00447b35  CMP EAX,EDI
00447b37  JZ 0x00447b3f
00447b39  PUSH EAX
00447b3a  CALL ESI
00447b3c  ADD ESP,0x4
00447b3f  MOV EAX,dword ptr [EBP + 0xfffffecc]
00447b45  MOV dword ptr [EBP + 0xfffffedc],EDI
00447b4b  MOV dword ptr [EBP + 0xfffffee0],EDI
00447b51  MOV dword ptr [EBP + 0xfffffee4],EDI
00447b57  CMP EAX,EDI
00447b59  JZ 0x00447b61
00447b5b  PUSH EAX
00447b5c  CALL ESI
00447b5e  ADD ESP,0x4
00447b61  MOV AL,0x1
00447b63  JMP 0x00447b67
00447b65  XOR AL,AL
00447b67  MOV ECX,dword ptr [EBP + -0xc]
00447b6a  MOV dword ptr FS:[0x0],ECX
00447b71  POP ECX
00447b72  POP EDI
00447b73  POP ESI
00447b74  POP EBX
00447b75  MOV ECX,dword ptr [EBP + -0x14]
00447b78  XOR ECX,EBP
00447b7a  CALL 0x004e9548
00447b7f  MOV ESP,EBP
00447b81  POP EBP
00447b82  RET 0x4

