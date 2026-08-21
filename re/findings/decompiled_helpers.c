// ==== 0003c194  FUN_0003c194 ====

undefined4 FUN_0003c194(int param_1,int param_2)

{
  int iVar1;
  undefined4 *puVar2;
  
  if ((-1 < param_2) && (iVar1 = FUN_00043bb8(param_1 + 0x3c), param_2 < iVar1)) {
    puVar2 = (undefined4 *)FUN_00043bd0(param_1 + 0x3c,param_2);
    return *puVar2;
  }
  return 0;
}



// ==== 0010a9fc  FUN_0010a9fc ====

uint FUN_0010a9fc(int param_1,undefined4 param_2)

{
  int iVar1;
  int *piVar2;
  uint uVar3;
  undefined1 auStack_110 [8];
  uint local_108;
  undefined4 local_100;
  uint local_fc;
  undefined4 local_f8;
  undefined1 *local_f4;
  int local_f0;
  int local_ec;
  int local_e8;
  undefined4 local_e4;
  undefined4 local_e0;
  code *local_dc;
  undefined4 local_d8;
  undefined1 **local_d4;
  undefined4 local_d0;
  int local_cc;
  int local_c8;
  undefined1 auStack_bc [4];
  undefined1 auStack_b8 [4];
  byte local_b4;
  int local_b0;
  int local_ac;
  int local_a8;
  int local_a4;
  undefined4 local_a0;
  int local_9c;
  byte local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = auStack_110;
  local_cc = *(int *)(param_1 + 0x20);
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_0010ad24 + 0x10aa36;
  local_d4 = &local_74;
  local_70 = (DAT_0010ad28 | 1) + 0x10aa4e;
  local_d0 = 0;
  local_c8 = param_1;
  local_a0 = param_2;
  local_9c = param_1;
  __Unwind_SjLj_Register(auStack_94);
  if ((local_cc == 0) || (iVar1 = FUN_00044c10(*(undefined4 *)(local_c8 + 0x20)), iVar1 == 0)) {
    local_98 = 0;
    goto LAB_0010acaa;
  }
  local_90 = 0xffffffff;
  FUN_000fff8c(local_c8);
  local_a4 = FUN_000f6a60();
  local_a8 = *(int *)(local_a4 + 4);
  local_ac = *(int *)(local_a4 + 8);
  if (local_a8 == 1) {
    local_d8 = *(undefined4 *)(local_c8 + 0x20);
    piVar2 = (int *)FUN_00044c10(*(undefined4 *)(local_c8 + 0x20));
    local_dc = *(code **)(*piVar2 + 0x5c);
    local_90 = 0xffffffff;
    local_e0 = 0xffffffff;
    local_e4 = (*local_dc)(piVar2,local_a0);
    local_90 = local_e0;
    local_b0 = FUN_0003c194(local_d8,local_e4);
    if (local_b0 == 0) {
      local_98 = 0;
      goto LAB_0010acaa;
    }
    if (local_ac == 2) {
      local_e8 = FUN_0004403c(local_c8);
      iVar1 = FUN_0004403c(local_b0);
      if (local_e8 == iVar1) {
        local_98 = 0;
        goto LAB_0010acaa;
      }
    }
    if (local_ac == 1) {
      local_ec = FUN_0004403c(local_c8);
      iVar1 = FUN_0004403c(local_b0);
      if (local_ec != iVar1) {
        local_98 = 0;
        goto LAB_0010acaa;
      }
    }
    if ((*(byte *)(local_a4 + 0xc) & 0xf) >> 3 == 0) {
      local_90 = 0xffffffff;
      uVar3 = FUN_0010d39c(local_b0);
      if ((uVar3 & 1) != 0) {
        if ((*(byte *)(local_a4 + 0xc) & 0x1f) >> 4 == 0) {
          local_98 = 0;
          goto LAB_0010acaa;
        }
        local_f4 = auStack_bc;
        local_f0 = local_b0;
        __ZNSaIcEC1Ev(local_f4);
        local_90 = 1;
        __ZNSsC1EPKcRKSaIcE(auStack_b8,"spottingBuff",local_f4);
        local_90 = 2;
        local_f8 = FUN_000b2294(PTR_DAT_0074c178,auStack_b8);
        local_90 = 3;
        local_fc = FUN_0010cd44(local_f0,local_f8,0xffffffff);
        local_90 = 4;
        __ZNSsD1Ev(auStack_b8);
        local_100 = __ZNSaIcED1Ev(auStack_bc);
        local_b4 = (byte)local_fc & 1;
        if ((local_fc & 1) == 0) {
          local_98 = 0;
          goto LAB_0010acaa;
        }
      }
    }
    if (((*(byte *)(local_a4 + 0xc) & 1) != 0) && (uVar3 = FUN_001003cc(local_b0), (uVar3 & 1) == 0)
       ) {
      local_98 = 0;
      goto LAB_0010acaa;
    }
    if (((*(byte *)(local_a4 + 0xc) & 3) >> 1 != 0) &&
       (uVar3 = FUN_001003cc(local_b0), (uVar3 & 1) != 0)) {
      local_98 = 0;
      goto LAB_0010acaa;
    }
  }
  local_98 = 1;
LAB_0010acaa:
  local_108 = (uint)local_98;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_108 & 1;
}



// ==== 0010ad2c  FUN_0010ad2c ====

uint FUN_0010ad2c(int param_1,undefined4 param_2)

{
  int iVar1;
  int *piVar2;
  uint uVar3;
  undefined4 local_1e0;
  undefined1 *local_1dc;
  undefined1 *local_1d8;
  uint local_1c4;
  undefined4 local_1c0;
  undefined4 local_1b8;
  uint local_1b4;
  int local_1b0;
  undefined1 *local_1ac;
  int local_1a8;
  uint local_1a4;
  int local_1a0;
  int local_19c;
  int local_198;
  int local_194;
  int local_18c;
  undefined4 *local_188;
  undefined4 local_184;
  uint local_180;
  uint local_17c;
  undefined4 local_178;
  undefined4 local_174;
  undefined1 *local_170;
  undefined4 local_16c;
  undefined4 local_168;
  code *local_164;
  int *local_160;
  undefined1 *local_15c;
  undefined4 local_158;
  code *local_154;
  int *local_150;
  undefined4 local_14c;
  code *local_148;
  int *local_144;
  undefined4 local_140;
  code *local_13c;
  int *local_138;
  int local_134;
  undefined4 local_130;
  undefined4 local_12c;
  code *local_128;
  undefined4 local_124;
  int *local_120;
  int local_11c;
  undefined4 local_118;
  undefined4 local_114;
  code *local_110;
  undefined4 local_10c;
  undefined1 **local_108;
  undefined4 local_104;
  int local_100;
  int local_fc;
  undefined1 auStack_f8 [4];
  undefined1 auStack_f4 [4];
  int local_f0;
  uint local_ec;
  undefined1 auStack_e8 [8];
  undefined1 auStack_e0 [16];
  undefined1 auStack_d0 [4];
  undefined1 auStack_cc [12];
  int *local_c0;
  byte local_bc;
  int local_b8;
  int local_b4;
  undefined1 auStack_b0 [8];
  int *local_a8;
  int local_a4;
  undefined4 local_a0;
  int local_9c;
  byte local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = (undefined1 *)&local_1e0;
  local_100 = *(int *)(param_1 + 0x20);
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_0010b324 + 0x10ad68;
  local_108 = &local_74;
  local_70 = (DAT_0010b328 | 1) + 0x10ad82;
  local_104 = 0;
  local_fc = param_1;
  local_a0 = param_2;
  local_9c = param_1;
  __Unwind_SjLj_Register(auStack_94);
  if ((local_100 == 0) || (iVar1 = FUN_00044c10(*(undefined4 *)(local_fc + 0x20)), iVar1 == 0)) {
    local_98 = 0;
    goto LAB_0010b26c;
  }
  local_10c = *(undefined4 *)(local_fc + 0x20);
  piVar2 = (int *)FUN_00044c10(*(undefined4 *)(local_fc + 0x20));
  local_110 = *(code **)(*piVar2 + 0x5c);
  local_90 = 0xffffffff;
  local_114 = 0xffffffff;
  local_118 = (*local_110)(piVar2,local_a0);
  local_90 = local_114;
  local_a4 = FUN_0003c194(local_10c,local_118);
  if (local_a4 != 0) {
    local_a8 = (int *)FUN_00044c10(*(undefined4 *)(local_fc + 0x20));
    local_11c = FUN_00044900(local_a4);
    local_90 = 0xffffffff;
    FUN_000fff8c(local_fc);
    iVar1 = FUN_000f6a70();
    if (local_11c == iVar1) {
      local_90 = 0xffffffff;
      FUN_000fff8c(local_a4);
      uVar3 = FUN_000447dc();
      if ((uVar3 & 1) == 0) {
        local_128 = *(code **)(*local_a8 + 0xdc);
        local_124 = *(undefined4 *)(local_fc + 0x20);
        local_120 = local_a8;
        local_12c = FUN_0004403c(local_fc);
        local_130 = FUN_000448ec(local_124,local_12c);
        FUN_000448cc(auStack_b0,local_a4);
        local_90 = 0xffffffff;
        uVar3 = (*local_128)(local_120,local_130,auStack_b0);
        if ((uVar3 & 1) == 0) {
          local_98 = 1;
          goto LAB_0010b26c;
        }
      }
    }
    iVar1 = FUN_00044900(local_a4);
    if (iVar1 != 9) {
      local_90 = 0xffffffff;
      FUN_000fff8c(local_a4);
      uVar3 = FUN_0011e7c4();
      if ((uVar3 & 1) == 0) {
        local_98 = 0;
        goto LAB_0010b26c;
      }
    }
  }
  local_90 = 0xffffffff;
  FUN_000fff8c(local_fc);
  local_b4 = FUN_000f6a60();
  local_134 = *(int *)(local_b4 + 4);
  local_b8 = local_134;
  if (local_134 == 3) {
    local_bc = 0;
    if ((*(byte *)(local_b4 + 0xc) & 0x3f) >> 5 != 0) {
      local_c0 = (int *)FUN_00044c10(*(undefined4 *)(local_fc + 0x20));
      local_15c = auStack_d0;
      FUN_000437c8();
      local_90 = 1;
      FUN_000437e4(auStack_cc,local_15c);
      FUN_00043804(auStack_d0);
      local_164 = *(code **)(*local_c0 + 0x6c);
      local_90 = 2;
      local_160 = local_c0;
      local_168 = local_a0;
      FUN_00060374(auStack_e0,0,0);
      local_90 = 3;
      local_16c = 0;
      FUN_00060374(auStack_e8,0,0);
      local_90 = 4;
      local_1d8 = auStack_e8;
      local_1dc = auStack_e0;
      local_1e0 = 1;
      local_170 = auStack_cc;
      local_174 = 1;
      local_178 = (*local_164)(local_160,local_170,local_168,1);
      local_ec = 0;
      while( true ) {
        local_90 = 5;
        local_17c = local_ec;
        local_180 = FUN_00043de4(auStack_cc);
        if (local_180 <= local_17c) break;
        local_184 = *(undefined4 *)(local_fc + 0x20);
        local_90 = 6;
        local_188 = (undefined4 *)FUN_00043dfc(auStack_cc,local_ec);
        local_90 = 7;
        local_18c = FUN_0003c194(local_184,*local_188);
        local_f0 = local_18c;
        if (local_18c != 0) {
          if (*(int *)(local_b4 + 8) == 1) {
            local_90 = 8;
            local_194 = FUN_0004403c(local_18c);
            local_90 = 9;
            local_198 = FUN_0004403c(local_fc);
            if (local_194 != local_198) goto LAB_0010b216;
          }
          if (*(int *)(local_b4 + 8) == 2) {
            local_90 = 10;
            local_19c = FUN_0004403c(local_f0);
            local_90 = 0xb;
            local_1a0 = FUN_0004403c(local_fc);
            if (local_19c == local_1a0) goto LAB_0010b216;
          }
          local_90 = 0xc;
          local_1a4 = FUN_0010d39c(local_f0);
          if ((local_1a4 & 1) != 0) {
            local_bc = 1;
            break;
          }
          local_90 = 0xd;
          local_1a8 = FUN_00044a14(local_f0);
          local_1ac = auStack_f8;
          __ZNSaIcEC1Ev();
          local_90 = 0xe;
          __ZNSsC1EPKcRKSaIcE(auStack_f4,"tf2a-engineer",local_1ac);
          local_90 = 0xf;
          local_1b0 = FUN_000b2294(PTR_DAT_0074c178,auStack_f4);
          local_1b4 = (uint)(local_1a8 == local_1b0);
          local_90 = 0x10;
          __ZNSsD1Ev(auStack_f4);
          local_1b8 = __ZNSaIcED1Ev(auStack_f8);
          if ((local_1b4 & 1) != 0) {
            local_bc = 1;
            break;
          }
        }
LAB_0010b216:
        local_ec = local_ec + 1;
      }
      local_90 = 0xffffffff;
      local_1c0 = FUN_00043a80(auStack_cc);
    }
    if ((local_bc & 1) == 0) {
      local_98 = 0;
      goto LAB_0010b26c;
    }
  }
  else if (local_134 == 2) {
    if ((*(byte *)(local_b4 + 0xc) & 0x7f) >> 6 != 0) {
      local_144 = (int *)FUN_00044c10(*(undefined4 *)(local_fc + 0x20));
      local_148 = *(code **)(*local_144 + 0xdc);
      local_90 = 0xffffffff;
      local_14c = FUN_0003d58c(*(undefined4 *)(local_fc + 0x20));
      local_90 = 0xffffffff;
      uVar3 = (*local_148)(local_144,local_14c,local_a0);
      if ((uVar3 & 1) == 0) {
        local_150 = (int *)FUN_00044c10(*(undefined4 *)(local_fc + 0x20));
        local_154 = *(code **)(*local_150 + 0xdc);
        local_158 = FUN_000440e8(*(undefined4 *)(local_fc + 0x20));
        local_90 = 0xffffffff;
        uVar3 = (*local_154)(local_150,local_158,local_a0);
        if ((uVar3 & 1) == 0) goto LAB_0010b25e;
      }
      local_98 = 0;
      goto LAB_0010b26c;
    }
  }
  else if (local_134 == 0) {
    local_138 = (int *)FUN_00044c10(*(undefined4 *)(local_fc + 0x20));
    local_13c = *(code **)(*local_138 + 0xdc);
    local_140 = FUN_000440e8(*(undefined4 *)(local_fc + 0x20));
    local_90 = 0xffffffff;
    uVar3 = (*local_13c)(local_138,local_140,local_a0);
    if ((uVar3 & 1) == 0) {
      local_98 = 0;
      goto LAB_0010b26c;
    }
  }
LAB_0010b25e:
  local_98 = 1;
LAB_0010b26c:
  local_1c4 = (uint)local_98;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_1c4 & 1;
}



// ==== 0010b32c  FUN_0010b32c ====

undefined1 FUN_0010b32c(int param_1,undefined4 param_2)

{
  int iVar1;
  int iVar2;
  uint uVar3;
  int iVar4;
  int iVar5;
  int iVar6;
  float fVar7;
  undefined4 uVar8;
  undefined1 local_c;
  
  iVar1 = FUN_0003c194(*(undefined4 *)(param_1 + 0x20),param_2);
  if (iVar1 == 0) {
    local_c = 0;
  }
  else {
    iVar2 = FUN_000fff8c(iVar1);
    if (iVar2 == 0) {
      local_c = 0;
    }
    else {
      FUN_000fff8c(param_1);
      uVar3 = FUN_0011eca0();
      if (((uVar3 & 1) == 0) && (uVar3 = FUN_0011ecb4(iVar2), (uVar3 & 1) == 0)) {
        local_c = 0;
      }
      else if (*(int *)(param_1 + 0x50) == 0) {
        local_c = 0;
      }
      else {
        iVar4 = FUN_000447d0(iVar2);
        if ((iVar4 == 1) || (iVar4 = FUN_000447d0(iVar2), iVar4 == 2)) {
          FUN_000fff8c(iVar1);
          iVar4 = FUN_000f6a60();
          if (iVar4 != 0) {
            iVar5 = *(int *)(iVar4 + 8);
            iVar1 = FUN_0004403c(iVar1);
            iVar6 = FUN_0004403c(param_1);
            if (iVar5 == 1) {
              if (iVar1 != iVar6) {
                return 0;
              }
              if (((*(byte *)(iVar4 + 0xc) & 7) >> 2 != 0) &&
                 (fVar7 = (float)FUN_000ff37c(param_1), fVar7 == 1.0)) {
                return 0;
              }
            }
            if ((iVar5 == 2) && (iVar1 == iVar6)) {
              return 0;
            }
          }
          uVar8 = FUN_00044658(iVar2);
          uVar3 = FUN_00114bc8(param_1,uVar8,0xffffffff);
          if ((uVar3 & 1) == 0) {
            local_c = 0;
          }
          else {
            uVar3 = FUN_001003cc(param_1);
            if (((uVar3 & 1) == 0) && (uVar3 = FUN_0011e884(iVar2), (uVar3 & 1) == 0)) {
              local_c = 0;
            }
            else {
              FUN_000fff8c(param_1);
              iVar1 = FUN_000447d0();
              if (iVar1 == 0) {
                local_c = 1;
              }
              else {
                local_c = 0;
              }
            }
          }
        }
        else {
          local_c = 0;
        }
      }
    }
  }
  return local_c;
}



// ==== 0010c9c4  FUN_0010c9c4 ====

undefined1 FUN_0010c9c4(int param_1,undefined4 param_2)

{
  int iVar1;
  undefined4 uVar2;
  undefined4 uVar3;
  uint uVar4;
  int *piVar5;
  code *pcVar6;
  undefined1 auStack_24 [8];
  byte local_1c;
  byte local_18;
  undefined4 local_14;
  int local_10;
  undefined1 local_c;
  
  local_14 = param_2;
  local_10 = param_1;
  iVar1 = FUN_00044900();
  if (iVar1 == 2) {
    local_18 = FUN_0010dd4c(param_1,local_14);
    local_18 = local_18 & 1;
    local_1c = 0;
    uVar2 = FUN_00040a68(*(undefined4 *)(param_1 + 0x20));
    FUN_000448cc(auStack_24,param_1);
    iVar1 = FUN_002eb500(uVar2,auStack_24);
    if (iVar1 == 7) {
      uVar2 = FUN_00040a68(*(undefined4 *)(param_1 + 0x20));
      iVar1 = FUN_002eb500(uVar2,local_14);
      if (iVar1 == 7) {
        iVar1 = FUN_00107dc0(param_1);
        local_1c = 0 < iVar1;
      }
    }
    if (((local_18 & 1) == 0) && ((local_1c & 1) == 0)) {
      local_c = 0;
    }
    else {
      piVar5 = *(int **)(param_1 + 0x44);
      pcVar6 = *(code **)(*piVar5 + 0xdc);
      uVar2 = *(undefined4 *)(param_1 + 0x20);
      uVar3 = FUN_0004403c(param_1);
      uVar2 = FUN_000448ec(uVar2,uVar3);
      uVar4 = (*pcVar6)(piVar5,uVar2,local_14);
      if ((uVar4 & 1) == 0) {
        uVar2 = *(undefined4 *)(param_1 + 0x20);
        uVar3 = (**(code **)(*piVar5 + 0x5c))(piVar5,local_14);
        iVar1 = FUN_0003c194(uVar2,uVar3);
        if (iVar1 != 0) {
          uVar2 = FUN_00044838(iVar1);
          uVar4 = FUN_0010cb38(param_1,uVar2);
          if ((uVar4 & 1) == 0) {
            return 0;
          }
        }
        local_c = 1;
      }
      else {
        local_c = 0;
      }
    }
  }
  else {
    local_c = 0;
  }
  return local_c;
}



// ==== 000f6a8c  FUN_000f6a8c ====

bool FUN_000f6a8c(int *param_1,int *param_2)

{
  bool bVar1;
  
  bVar1 = true;
  if (*param_1 == *param_2) {
    bVar1 = param_1[1] != param_2[1];
  }
  return bVar1;
}



// ==== 00060374  FUN_00060374 ====

undefined4 FUN_00060374(undefined4 param_1,undefined4 param_2,undefined4 param_3)

{
  FUN_00061180(param_1,param_2,param_3);
  return param_1;
}



// ==== 0011bcf8  FUN_0011bcf8 ====

void FUN_0011bcf8(int param_1,byte param_2,undefined4 param_3)

{
  uint uVar1;
  
  uVar1 = (**(code **)(*(int *)(param_1 + 0x18) + 0x1c))(param_1 + 0x18);
  if ((uVar1 & 1) != 0) {
    FUN_001017d0(*(undefined4 *)(param_1 + 0x1c),param_2 & 1,param_3);
  }
  return;
}



// ==== 000f2ce8  FUN_000f2ce8 ====

undefined4 FUN_000f2ce8(int *param_1)

{
  undefined *puVar1;
  int iVar2;
  undefined4 uVar3;
  undefined4 uVar4;
  undefined4 local_c;
  
  iVar2 = FUN_000e2844(param_1[4]);
  puVar1 = PTR_DAT_0074c188;
  if (iVar2 < 0) {
    uVar3 = (**(code **)(*param_1 + 0xf0))(param_1);
    local_c = FUN_000a78ec(puVar1,uVar3);
  }
  else {
    uVar3 = FUN_000e2854(param_1[4]);
    uVar4 = FUN_000e2844(param_1[4]);
    iVar2 = FUN_000a8d84(PTR_DAT_0074c188,uVar3,uVar4);
    if (iVar2 == 0) {
      local_c = 0;
    }
    else {
      local_c = FUN_000f6afc(iVar2);
    }
  }
  return local_c;
}



// ==== 000f6600  FUN_000f6600 ====

undefined4 FUN_000f6600(int param_1)

{
  return *(undefined4 *)(param_1 + 0xc);
}



// ==== 000f660c  FUN_000f660c ====

void FUN_000f660c(undefined4 param_1,int param_2)

{
  FUN_000f9774(param_1,param_2 + 4);
  return;
}



// ==== 000f6624  FUN_000f6624 ====

int FUN_000f6624(int *param_1)

{
  return param_1[1] - *param_1 >> 2;
}



// ==== 000f663c  FUN_000f663c ====

int FUN_000f663c(int *param_1,int param_2)

{
  return *param_1 + param_2 * 4;
}



// ==== 0010c05c  FUN_0010c05c ====

uint FUN_0010c05c(int param_1,int param_2,byte param_3,byte param_4)

{
  byte bVar1;
  int iVar2;
  undefined4 uVar3;
  uint uVar4;
  float fVar5;
  uint in_fpscr;
  uint uVar6;
  undefined4 local_180 [2];
  uint local_178;
  float local_174;
  undefined4 local_170;
  float local_16c;
  undefined4 local_164;
  undefined4 local_160;
  int local_15c;
  undefined4 local_158;
  undefined4 local_154;
  undefined1 *local_150;
  uint local_14c;
  uint local_144;
  int local_140;
  uint local_13c;
  undefined4 local_138;
  undefined4 local_134;
  int local_130;
  uint local_12c;
  undefined4 local_128;
  undefined4 local_124;
  undefined4 local_120;
  undefined4 local_11c;
  int local_118;
  undefined4 local_114;
  undefined4 local_110;
  undefined1 *local_10c;
  uint local_108;
  undefined4 local_104;
  int local_100;
  undefined4 local_fc;
  undefined1 **local_f8;
  uint local_f4;
  int local_f0;
  int local_ec;
  undefined4 local_e8;
  int local_e4;
  undefined1 auStack_e0 [4];
  char local_dc;
  byte local_d8;
  byte local_d4;
  byte local_d0;
  byte local_cc;
  int local_c8;
  undefined1 auStack_bc [4];
  byte local_b8;
  byte local_b4;
  byte local_b0;
  int local_ac;
  byte local_a8;
  byte local_a4;
  int local_a0;
  int local_9c;
  byte local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_a4 = param_3 & 1;
  local_a8 = param_4 & 1;
  local_f0 = param_1;
  local_a0 = param_2;
  local_9c = param_1;
  FUN_000fff8c();
  local_f4 = FUN_0011e834();
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_0010c83c + 0x10c0b0;
  local_f8 = &local_74;
  local_70 = (DAT_0010c840 | 1) + 0x10c0c8;
  local_fc = 0;
  local_74 = &stack0xfffffff8;
  local_6c = (undefined1 *)local_180;
  __Unwind_SjLj_Register(auStack_94);
  if ((local_f4 & 1) == 0) {
    local_98 = 0;
  }
  else {
    local_90 = 0xffffffff;
    local_ac = FUN_0003c194(*(undefined4 *)(local_f0 + 0x20),local_a0);
    if (local_ac == 0) {
      local_98 = 0;
    }
    else if (local_a0 == *(int *)(local_f0 + 0x24)) {
      local_98 = 0;
    }
    else {
      local_100 = FUN_0004403c(local_ac);
      iVar2 = FUN_0004403c(local_f0);
      if (local_100 == iVar2) {
        local_90 = 0xffffffff;
        FUN_000fff8c(local_ac);
        uVar3 = FUN_0011e600();
        local_90 = 0xffffffff;
        local_b0 = FUN_000a9f30(uVar3,"Structure");
        local_b0 = local_b0 & 1;
        local_90 = 0xffffffff;
        FUN_000fff8c(local_f0);
        uVar4 = FUN_0011e848();
        if (((uVar4 & 1) == 0) || ((local_b0 & 1) != 0)) {
          local_90 = 0xffffffff;
          FUN_000fff8c(local_ac);
          uVar4 = FUN_0011e85c();
          if ((uVar4 & 1) == 0) {
            local_90 = 0xffffffff;
            uVar4 = FUN_0010d39c(local_ac);
            local_104 = 0;
            if ((uVar4 & 1) != 0) {
              local_90 = 0xffffffff;
              FUN_000fff8c(local_f0);
              local_104 = FUN_0011e870();
            }
            local_b4 = (byte)local_104 & 1;
            local_90 = 0xffffffff;
            FUN_000fff8c(local_f0);
            uVar4 = FUN_0011e848();
            local_108 = 0;
            if ((uVar4 & 1) != 0) {
              local_108 = (uint)local_b0;
            }
            local_b8 = (byte)local_108 & 1;
            if (((local_b4 & 1) == 0) && ((local_108 & 1) == 0)) {
              local_98 = 0;
              goto LAB_0010c7ac;
            }
          }
          uVar4 = FUN_001003cc(local_ac);
          if ((uVar4 & 1) == 0) {
            local_90 = 0xffffffff;
            FUN_000fff8c(local_f0);
            uVar4 = FUN_0011e884();
            if ((uVar4 & 1) == 0) {
              local_98 = 0;
              goto LAB_0010c7ac;
            }
          }
          DataMemoryBarrier(0x1b);
          if (((DAT_007febe8 & 1) == 0) && (iVar2 = ___cxa_guard_acquire(&DAT_007febe8), iVar2 != 0)
             ) {
            local_10c = auStack_bc;
            FUN_000437c8();
            local_90 = 1;
            FUN_000437e4(&DAT_007febdc,local_10c);
            local_110 = FUN_00043804(auStack_bc);
            local_114 = ___cxa_atexit(&FUN_00043a80_1,&DAT_007febdc,PTR___mh_execute_header_0074c15c
                                     );
            ___cxa_guard_release(&DAT_007febe8);
          }
          local_11c = *(undefined4 *)(local_f0 + 0x20);
          local_118 = local_ac;
          local_120 = FUN_0004403c(local_f0);
          local_124 = FUN_000448ec(local_11c,local_120);
          local_90 = 0xffffffff;
          local_c8 = FUN_0010d3bc(local_118,local_124,&DAT_007febdc);
          local_128 = 0;
          if (0 < local_c8) {
            local_90 = 0xffffffff;
            FUN_000fff8c(local_f0);
            local_128 = FUN_0011e898();
          }
          local_cc = (byte)local_128 & 1;
          local_90 = 0xffffffff;
          FUN_000fff8c(local_f0);
          iVar2 = FUN_000f6a80();
          local_12c = 0;
          if (-1 < iVar2) {
            local_90 = 0xffffffff;
            local_130 = local_ac;
            FUN_000fff8c(local_f0);
            local_134 = FUN_000f6a80();
            local_90 = 0xffffffff;
            local_138 = 0xffffffff;
            local_12c = FUN_0010cd44(local_130,local_134,0xffffffff);
            local_12c = local_12c ^ 1;
          }
          local_d0 = (byte)local_12c & 1;
          local_90 = 0xffffffff;
          FUN_000fff8c(local_f0);
          uVar4 = FUN_0011e8ac();
          local_13c = 1;
          if (((uVar4 & 1) == 0) && (local_13c = 1, (local_d0 & 1) == 0)) {
            local_13c = (uint)local_cc;
          }
          local_d4 = (byte)local_13c & 1;
          local_140 = FUN_0011e380(local_ac);
          local_90 = 0xffffffff;
          iVar2 = FUN_0010202c(local_ac,0);
          local_144 = 0;
          if (local_140 < iVar2) {
            local_90 = 0xffffffff;
            fVar5 = (float)FUN_0010d4b0(local_f0);
            uVar4 = in_fpscr & 0xfffffff | (uint)(fVar5 < 0.0) << 0x1f |
                    (uint)(fVar5 == 0.0) << 0x1e;
            in_fpscr = uVar4 | (uint)NAN(fVar5) << 0x1c;
            bVar1 = (byte)(uVar4 >> 0x18);
            local_144 = (uint)(!(bool)(bVar1 >> 6 & 1) &&
                              bVar1 >> 7 == ((byte)(in_fpscr >> 0x1c) & 1));
          }
          local_d8 = (byte)local_144;
          if (((local_d4 & 1) == 0) && (local_d8 == 0)) {
            local_98 = 0;
          }
          else {
            local_90 = 0xffffffff;
            FUN_000fff8c(local_f0);
            uVar4 = FUN_0011e8c0();
            local_14c = 1;
            if ((uVar4 & 1) == 0) {
              local_14c = (uint)(*(int *)(local_f0 + 0x6c) != local_a0);
            }
            local_dc = (char)local_14c;
            if ((local_dc == '\0') && ((local_d8 & 1) == 0)) {
              local_98 = 0;
            }
            else {
              if ((local_a8 & 1) != 0) {
                local_90 = 0xffffffff;
                FUN_000fff8c(local_f0);
                iVar2 = FUN_0011e780();
                if ((*(byte *)(iVar2 + 0x38) & 1) != 0) {
                  local_90 = 0xffffffff;
                  FUN_000fff8c(local_f0);
                  iVar2 = FUN_000f6a80();
                  if (iVar2 < 0) {
                    DataMemoryBarrier(0x1b);
                    if (((DAT_007febf8 & 1) == 0) &&
                       (iVar2 = ___cxa_guard_acquire(&DAT_007febf8), iVar2 != 0)) {
                      local_150 = auStack_e0;
                      FUN_0011e8d4();
                      local_90 = 2;
                      FUN_0011e8f0(&DAT_007febec,local_150);
                      local_154 = FUN_0011e910(auStack_e0);
                      local_158 = ___cxa_atexit(&FUN_0011e92c_1,&DAT_007febec,
                                                PTR___mh_execute_header_0074c15c);
                      ___cxa_guard_release(&DAT_007febf8);
                    }
                    local_90 = 0xffffffff;
                    FUN_0011e948(&DAT_007febec);
                    local_15c = local_ac;
                    local_160 = FUN_00044838(local_f0);
                    local_90 = 0xffffffff;
                    FUN_000fff8c(local_f0);
                    iVar2 = FUN_0011e780();
                    local_180[0] = *(undefined4 *)(iVar2 + 0x30);
                    local_90 = 0xffffffff;
                    local_164 = local_180[0];
                    iVar2 = FUN_0010d5a0(local_f0,&DAT_007febec,local_15c,local_160);
                    if (iVar2 < 1) {
                      local_98 = 0;
                      goto LAB_0010c7ac;
                    }
                  }
                }
              }
              if ((local_a4 & 1) != 0) {
                local_90 = 0xffffffff;
                local_e4 = FUN_001078f8(local_f0);
                local_16c = (float)VectorSignedToFloat(local_e4,(byte)(in_fpscr >> 0x16) & 3);
                local_90 = 0xffffffff;
                FUN_000fff8c(local_f0);
                fVar5 = (float)FUN_0011e95c();
                local_e4 = (int)(local_16c * fVar5);
                local_90 = 0xffffffff;
                local_170 = 1;
                iVar2 = FUN_0010cc68(local_f0,local_a0,1);
                if (local_e4 < iVar2) {
                  local_98 = 0;
                  goto LAB_0010c7ac;
                }
              }
              local_90 = 0xffffffff;
              FUN_000fff8c(local_f0);
              fVar5 = (float)FUN_0011e96c();
              uVar4 = in_fpscr & 0xfffffff | (uint)(fVar5 < 0.0) << 0x1f |
                      (uint)(fVar5 == 0.0) << 0x1e;
              uVar6 = uVar4 | (uint)NAN(fVar5) << 0x1c;
              bVar1 = (byte)(uVar4 >> 0x18);
              if (!(bool)(bVar1 >> 6 & 1) && bVar1 >> 7 == ((byte)(uVar6 >> 0x1c) & 1)) {
                local_e8 = 100;
                iVar2 = FUN_0011e380(local_f0);
                local_174 = (float)VectorSignedToFloat(iVar2 + -100,(byte)(uVar6 >> 0x16) & 3);
                local_90 = 0xffffffff;
                FUN_000fff8c(local_f0);
                fVar5 = (float)FUN_0011e96c();
                local_ec = (int)(local_174 / fVar5);
                if (local_ec < 1) {
                  local_98 = 0;
                  goto LAB_0010c7ac;
                }
              }
              local_98 = 1;
            }
          }
        }
        else {
          local_98 = 0;
        }
      }
      else {
        local_98 = 0;
      }
    }
  }
LAB_0010c7ac:
  local_178 = (uint)local_98;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_178 & 1;
}



// ==== 0010b54c  FUN_0010b54c ====

uint FUN_0010b54c(int param_1,undefined4 param_2,undefined1 *param_3)

{
  uint uVar1;
  int *piVar2;
  int iVar3;
  undefined1 auStack_220 [20];
  uint local_20c;
  undefined4 local_208;
  int local_204;
  int local_200;
  int local_1fc;
  int local_1f8;
  int local_1f4;
  int local_1f0;
  int local_1ec;
  int local_1e8;
  int local_1e4;
  int local_1e0;
  undefined4 local_1d8;
  undefined4 local_1d4;
  undefined4 local_1d0;
  undefined4 local_1cc;
  undefined1 *local_1c8;
  int local_1c4;
  undefined4 local_1c0;
  undefined4 local_1bc;
  undefined4 local_1b8;
  undefined4 local_1b4;
  undefined4 local_1b0;
  undefined4 local_1ac;
  int local_1a8;
  int local_1a4;
  undefined4 local_1a0;
  undefined4 local_19c;
  code *local_198;
  undefined4 local_194;
  int *local_190;
  undefined4 local_18c;
  undefined4 local_188;
  undefined4 local_184;
  undefined4 local_180;
  code *local_17c;
  undefined4 local_178;
  int *local_174;
  undefined4 local_170;
  undefined1 **local_16c;
  int local_168;
  int local_164;
  int local_160;
  byte local_15c;
  byte local_158;
  undefined1 local_154 [8];
  int local_14c;
  undefined4 local_148;
  undefined1 local_144 [8];
  int local_13c;
  int local_138;
  int local_134;
  int local_130;
  byte local_12c;
  int local_128;
  int local_124;
  int local_120;
  int local_11c;
  byte local_118;
  byte local_114;
  int local_110;
  byte local_10c;
  byte local_100;
  undefined1 auStack_fc [4];
  undefined1 auStack_f8 [4];
  byte local_f4;
  int local_f0;
  int local_ec;
  undefined4 local_e8;
  int local_e4;
  int local_e0;
  int local_dc;
  int local_d8;
  undefined1 auStack_d4 [8];
  int *local_cc;
  byte local_c8;
  undefined1 auStack_c4 [8];
  int *local_bc;
  int local_b8;
  int local_b4;
  byte local_b0;
  int local_ac;
  int local_a8;
  undefined1 *local_a4;
  undefined4 local_a0;
  int local_9c;
  byte local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_160 = param_1;
  local_a4 = param_3;
  local_a0 = param_2;
  local_9c = param_1;
  FUN_000fff8c();
  local_a8 = FUN_0011e780();
  local_164 = *(int *)(local_a8 + 0x84);
  local_168 = FUN_000fff80(local_160);
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_0010c054 + 0x10b5a4;
  local_16c = &local_74;
  local_70 = (DAT_0010c058 | 1) + 0x10b5bc;
  local_170 = 0;
  local_74 = &stack0xfffffff8;
  local_6c = auStack_220;
  __Unwind_SjLj_Register(auStack_94);
  if (local_168 < local_164) {
    local_98 = 0;
    goto LAB_0010bfee;
  }
  local_90 = 0xffffffff;
  local_ac = FUN_0003c194(*(undefined4 *)(local_160 + 0x20),local_a0);
  if (local_ac == 0) {
    local_98 = 0;
    goto LAB_0010bfee;
  }
  uVar1 = FUN_001003cc(local_ac);
  if ((uVar1 & 1) == 0) {
    local_90 = 0xffffffff;
    uVar1 = FUN_0010cb38(local_160,local_a0);
    if ((uVar1 & 1) == 0) {
      local_98 = 0;
      goto LAB_0010bfee;
    }
  }
  local_90 = 0xffffffff;
  local_b0 = FUN_0010cbc0(local_160,local_a0);
  local_b0 = local_b0 & 1;
  local_90 = 0xffffffff;
  FUN_000fff8c(local_160);
  local_b4 = FUN_0011e790();
  if (local_b4 < 0) {
    local_90 = 0xffffffff;
    FUN_000fff8c(local_160);
    uVar1 = FUN_0011e79c();
    if ((uVar1 & 1) != 0) {
      local_b4 = FUN_00044a14(local_ac);
    }
  }
  if (local_b4 < 0) {
    local_90 = 0xffffffff;
    FUN_000fff8c(local_160);
    uVar1 = FUN_0011e7b0();
    if (((uVar1 & 1) != 0) || (0.0 < *(float *)(local_a8 + 0x5c))) goto LAB_0010b6d8;
    if ((local_b0 & 1) == 0) {
      local_98 = 0;
      goto LAB_0010bfee;
    }
    uVar1 = FUN_001003cc(local_ac);
    if ((uVar1 & 1) == 0) {
      local_c8 = 0;
      local_cc = *(int **)(local_160 + 0x44);
      iVar3 = FUN_00044900(local_ac);
      if (iVar3 == 9) {
        local_188 = FUN_00044838(local_ac);
        local_90 = 0xffffffff;
        local_18c = 1;
        iVar3 = FUN_0010cc68(local_160,local_188,1);
        if (iVar3 < 2) {
          local_198 = *(code **)(*local_cc + 0xdc);
          local_194 = *(undefined4 *)(local_160 + 0x20);
          local_190 = local_cc;
          local_19c = FUN_0004403c(local_160);
          local_1a0 = FUN_000448ec(local_194,local_19c);
          FUN_000448cc(auStack_d4,local_ac);
          local_90 = 0xffffffff;
          uVar1 = (*local_198)(local_190,local_1a0,auStack_d4);
          if ((uVar1 & 1) != 0) {
            local_c8 = 1;
          }
        }
      }
      if ((local_c8 & 1) == 0) {
        local_98 = 0;
        goto LAB_0010bfee;
      }
    }
  }
  else {
LAB_0010b6d8:
    if (((local_b0 & 1) == 0) && (uVar1 = FUN_001003cc(local_ac), (uVar1 & 1) != 0)) {
      local_98 = 0;
      goto LAB_0010bfee;
    }
    local_90 = 0xffffffff;
    FUN_000fff8c(local_ac);
    uVar1 = FUN_000447dc();
    if (((uVar1 & 1) != 0) && (uVar1 = FUN_001003cc(local_ac), (uVar1 & 1) == 0)) {
      local_98 = 0;
      goto LAB_0010bfee;
    }
    local_90 = 0xffffffff;
    local_b8 = FUN_000b2204(PTR_DAT_0074c178,local_b4);
    if (local_b8 != 0) {
      local_bc = (int *)FUN_00044c10(*(undefined4 *)(local_160 + 0x20));
      uVar1 = FUN_001003cc(local_ac);
      if ((uVar1 & 1) == 0) {
        local_17c = *(code **)(*local_bc + 0xdc);
        local_178 = *(undefined4 *)(local_160 + 0x20);
        local_174 = local_bc;
        local_180 = FUN_0004403c(local_160);
        local_184 = FUN_000448ec(local_178,local_180);
        FUN_000448cc(auStack_c4,local_ac);
        local_90 = 0xffffffff;
        uVar1 = (*local_17c)(local_174,local_184,auStack_c4);
        if (((uVar1 & 1) != 0) && (uVar1 = FUN_0011e7c4(local_b8), (uVar1 & 1) == 0)) {
          local_98 = 0;
          goto LAB_0010bfee;
        }
      }
    }
  }
  local_90 = 0xffffffff;
  FUN_000fff8c(local_160);
  uVar1 = FUN_0011e7d8();
  if ((uVar1 & 1) == 0) {
    local_d8 = 0;
    while( true ) {
      local_1a4 = local_d8;
      piVar2 = (int *)FUN_000f6ad4(local_ac);
      local_90 = 0xffffffff;
      iVar3 = (**(code **)(*piVar2 + 0x4c))();
      if (iVar3 <= local_1a4) break;
      piVar2 = (int *)FUN_000f6ad4(local_ac);
      local_90 = 0xffffffff;
      local_1a8 = 0;
      local_dc = (**(code **)(*piVar2 + 0x50))(piVar2,local_d8);
      if (local_dc != local_1a8) {
        local_90 = 0xffffffff;
        local_e0 = FUN_000fff8c(local_dc);
        if (((local_e0 != 0) && (iVar3 = FUN_000447d0(local_e0), iVar3 == 2)) &&
           (local_e4 = FUN_000f6aec(local_e0), local_e4 != 0)) {
          local_90 = 0xffffffff;
          uVar1 = FUN_000b6dc0(local_e4,8);
          if ((uVar1 & 1) != 0) {
            local_98 = 0;
            goto LAB_0010bfee;
          }
          local_90 = 0xffffffff;
          uVar1 = FUN_000b6dc0(local_e4,9);
          if ((uVar1 & 1) != 0) {
            local_1ac = FUN_00044838(local_ac);
            local_90 = 0xffffffff;
            local_1b0 = 1;
            iVar3 = FUN_0010cc68(local_160,local_1ac,1);
            if ((1 < iVar3) && (uVar1 = FUN_001003cc(local_ac), (uVar1 & 1) != 0)) {
              local_98 = 0;
              goto LAB_0010bfee;
            }
          }
        }
      }
      local_d8 = local_d8 + 1;
    }
    local_90 = 0xffffffff;
    FUN_000fff8c(local_ac);
    iVar3 = FUN_000f6aec();
    if (iVar3 != 0) {
      local_90 = 0xffffffff;
      FUN_000fff8c(local_ac);
      local_e8 = FUN_000f6aec();
      local_90 = 0xffffffff;
      uVar1 = FUN_000b6dc0(local_e8,8);
      if ((uVar1 & 1) != 0) {
        local_98 = 0;
        goto LAB_0010bfee;
      }
      local_90 = 0xffffffff;
      uVar1 = FUN_000b6dc0(local_e8,9);
      if ((uVar1 & 1) != 0) {
        local_1b4 = FUN_00044838(local_ac);
        local_90 = 0xffffffff;
        local_1b8 = 1;
        iVar3 = FUN_0010cc68(local_160,local_1b4,1);
        if ((1 < iVar3) && (uVar1 = FUN_001003cc(local_ac), (uVar1 & 1) != 0)) {
          local_98 = 0;
          goto LAB_0010bfee;
        }
      }
    }
  }
  local_90 = 0xffffffff;
  local_1bc = 1;
  local_ec = FUN_0010cc68(local_160,local_a0,1);
  local_90 = 0xffffffff;
  local_f0 = FUN_001078f8(local_160);
  if (local_f0 < local_ec) {
    local_100 = 0;
    local_10c = 0;
    local_1c0 = 0;
    if ((*(byte *)(local_a8 + 0x26) & 1) != 0) {
      local_1c8 = auStack_fc;
      local_1c4 = local_ac;
      __ZNSaIcEC1Ev(local_1c8);
      local_100 = 1;
      local_90 = 1;
      __ZNSsC1EPKcRKSaIcE(auStack_f8,"spottingBuff",local_1c8);
      local_10c = 1;
      local_90 = 2;
      local_1cc = FUN_000b2294(PTR_DAT_0074c178,auStack_f8);
      local_90 = 3;
      local_1d0 = FUN_0010cd44(local_1c4,local_1cc,0xffffffff);
      local_1c0 = local_1d0;
    }
    local_1d4 = local_1c0;
    if ((local_10c & 1) != 0) {
      local_90 = 4;
      __ZNSsD1Ev(auStack_f8);
    }
    if ((local_100 & 1) != 0) {
      local_1d8 = __ZNSaIcED1Ev(auStack_fc);
    }
    local_f4 = (byte)local_1d4 & 1;
    local_110 = 0;
    local_90 = 0xffffffff;
    local_114 = FUN_0010cdf8(local_160,local_a0,&local_110);
    local_114 = local_114 & 1;
    if (((local_114 == 0) && (local_110 != 0)) && (local_a4 != (undefined1 *)0x0)) {
      *local_a4 = 1;
    }
    local_90 = 0xffffffff;
    local_118 = FUN_0010cf74(local_160,local_a0,0);
    local_118 = local_118 & 1;
    FUN_000448cc(&local_120,local_ac);
    local_124 = _abs(*(int *)(local_160 + 0x48) - local_120);
    local_128 = _abs(*(int *)(local_160 + 0x4c) - local_11c);
    local_12c = 0;
    if (local_11c == *(int *)(local_160 + 0x4c)) {
      if (*(int *)(local_160 + 0x48) < local_120) {
        local_90 = 0xffffffff;
        local_1e0 = local_f0;
        local_1e4 = local_124;
        FUN_000fff8c(local_160);
        iVar3 = FUN_0011e648();
        if (iVar3 + local_1e0 < local_1e4) goto LAB_0010bd14;
LAB_0010bd44:
        local_12c = 1;
      }
      else {
LAB_0010bd14:
        if (local_120 < *(int *)(local_160 + 0x48)) {
          local_90 = 0xffffffff;
          local_1e8 = local_f0;
          local_1ec = local_124;
          FUN_000fff8c(local_160);
          iVar3 = FUN_0011e7ec();
          if (local_1ec <= local_1e8 - iVar3) goto LAB_0010bd44;
        }
      }
    }
    if (local_120 == *(int *)(local_160 + 0x48)) {
      if (*(int *)(local_160 + 0x4c) < local_11c) {
        local_90 = 0xffffffff;
        local_1f0 = local_f0;
        local_1f4 = local_128;
        FUN_000fff8c(local_160);
        iVar3 = FUN_0011e658();
        if (iVar3 + local_1f0 < local_1f4) goto LAB_0010bd8a;
LAB_0010bdba:
        local_12c = 1;
      }
      else {
LAB_0010bd8a:
        if (local_11c < *(int *)(local_160 + 0x4c)) {
          local_90 = 0xffffffff;
          local_1f8 = local_f0;
          local_1fc = local_128;
          FUN_000fff8c(local_160);
          iVar3 = FUN_0011e7fc();
          if (local_1fc <= local_1f8 - iVar3) goto LAB_0010bdba;
        }
      }
    }
    if (((((local_f4 & 1) == 0) && ((local_114 & 1) == 0)) && ((local_12c & 1) == 0)) &&
       ((local_118 & 1) == 0)) {
      local_98 = 0;
      goto LAB_0010bfee;
    }
  }
  uVar1 = FUN_000f65ec(PTR_DAT_0074c188);
  if ((uVar1 & 1) != 0) {
    FUN_000448cc(&local_134,local_ac);
    if ((local_134 != *(int *)(local_160 + 0x48)) && (local_130 != *(int *)(local_160 + 0x4c))) {
      local_98 = 0;
      goto LAB_0010bfee;
    }
    uVar1 = FUN_0011e80c(PTR_DAT_0074c188);
    if ((uVar1 & 1) != 0) {
      local_90 = 0xffffffff;
      FUN_000ef49c(&local_13c,&local_134,local_160 + 0x48);
      if (local_13c != 0) {
        local_200 = _abs(local_13c);
        local_13c = ___divsi3(local_13c,local_200);
      }
      if (local_138 != 0) {
        local_204 = _abs(local_138);
        local_138 = ___divsi3(local_138,local_204);
      }
      local_90 = 0xffffffff;
      FUN_000f6678(local_144,local_160 + 0x48,&local_13c);
      while (uVar1 = FUN_000f6a8c(local_144,&local_134), (uVar1 & 1) != 0) {
        piVar2 = (int *)FUN_00044c78(local_160);
        local_90 = 0xffffffff;
        local_208 = 0xffffffff;
        local_148 = (**(code **)(*piVar2 + 0x5c))(piVar2,local_144);
        local_90 = local_208;
        local_14c = FUN_0003c194(*(undefined4 *)(local_160 + 0x20),local_148);
        if ((local_14c != 0) && (uVar1 = FUN_001003cc(local_14c), (uVar1 & 1) != 0)) {
          local_98 = 0;
          goto LAB_0010bfee;
        }
        local_90 = 0xffffffff;
        FUN_000f6678(local_154,local_144,&local_13c);
      }
    }
  }
  local_158 = 0.0 < *(float *)(local_a8 + 0x20);
  local_15c = *(byte *)(local_a8 + 0x24) & 1;
  uVar1 = FUN_0011e820(PTR_DAT_0074c188);
  if ((((uVar1 & 1) != 0) && ((local_158 & 1) == 0)) && ((local_15c & 1) == 0)) {
    local_90 = 0xffffffff;
    uVar1 = FUN_0010d1b8(local_160,local_ac,0);
    if ((uVar1 & 1) != 0) {
      if (local_a4 != (undefined1 *)0x0) {
        *local_a4 = 1;
      }
      local_98 = 0;
      goto LAB_0010bfee;
    }
  }
  local_98 = 1;
LAB_0010bfee:
  local_20c = (uint)local_98;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_20c & 1;
}



// ==== 0011bd3c  FUN_0011bd3c ====

undefined4 FUN_0011bd3c(undefined4 param_1,undefined4 param_2)

{
  int iVar1;
  undefined4 uVar2;
  int iVar3;
  int iVar4;
  uint uVar5;
  uint local_40;
  undefined4 local_c;
  
  FUN_000fff8c();
  iVar1 = FUN_0011e780();
  uVar2 = FUN_00044838(param_2);
  iVar3 = FUN_0010cc68(param_1,uVar2,1);
  iVar4 = FUN_001078f8(param_1);
  if ((iVar4 < iVar3) && (iVar3 <= *(int *)(iVar1 + 0x1c))) {
    local_c = 4;
  }
  else {
    uVar2 = FUN_00044838(param_2);
    uVar5 = FUN_0010cf74(param_1,uVar2,0);
    if ((uVar5 & 1) == 0) {
      if ((0 < *(int *)(iVar1 + 0x48)) &&
         (uVar5 = FUN_00113d98(param_2,0xbf800000), (uVar5 & 1) == 0)) {
        return 1;
      }
      if (((*(byte *)(iVar1 + 0x70) & 1) != 0) &&
         (uVar5 = FUN_00113d98(param_2,0xbf800000), (uVar5 & 1) != 0)) {
        return 1;
      }
      if ((*(float *)(iVar1 + 0x5c) <= 0.0) || (iVar1 = FUN_00044900(param_2), iVar1 != 9)) {
        FUN_000fff8c(param_1);
        iVar1 = FUN_0011e790();
        local_40 = 1;
        if (iVar1 < 0) {
          FUN_000fff8c(param_1);
          local_40 = FUN_0011e79c();
        }
        if (((local_40 & 1) == 0) || (iVar1 = FUN_00044900(param_2), iVar1 != 9)) {
          local_c = 0;
        }
        else {
          local_c = 1;
        }
      }
      else {
        local_c = 1;
      }
    }
    else {
      local_c = 4;
    }
  }
  return local_c;
}



