// ==== 000f44cc  size=3458  class=[GameBoard]  FUN_000f44cc ====

void FUN_000f44cc(int *param_1,undefined4 param_2)

{
  int iVar1;
  uint uVar2;
  undefined4 *puVar3;
  undefined4 uVar4;
  undefined1 auStack_370 [16];
  undefined4 local_360;
  undefined4 local_35c;
  undefined4 local_358;
  int local_354;
  undefined4 local_350;
  undefined4 local_34c;
  undefined4 local_348;
  int local_344;
  undefined4 local_340;
  undefined4 local_33c;
  int local_338;
  undefined4 local_334;
  int local_330;
  undefined4 local_32c;
  undefined4 local_328;
  undefined4 local_324;
  int local_320;
  code *local_31c;
  int *local_318;
  undefined4 local_314;
  undefined4 local_310;
  int local_30c;
  undefined4 local_308;
  undefined4 local_304;
  int local_300;
  int local_2fc;
  int local_2f8;
  undefined4 local_2f4;
  undefined4 local_2f0;
  int local_2ec;
  undefined4 local_2e4;
  code *local_2e0;
  undefined4 local_2dc;
  int local_2d8;
  undefined1 *local_2d4;
  undefined4 local_2d0;
  undefined4 local_2cc;
  int local_2c8;
  undefined4 local_2c4;
  undefined4 local_2c0;
  int local_2bc;
  int local_2b8;
  int local_2b4;
  undefined4 local_2b0;
  undefined4 local_2ac;
  int local_2a8;
  undefined4 local_2a4;
  undefined4 local_2a0;
  undefined4 local_29c;
  int local_298;
  code *local_294;
  int *local_290;
  int local_28c;
  int local_288;
  int local_284;
  undefined4 local_280;
  undefined4 local_27c;
  int local_278;
  int local_274;
  int local_270;
  int local_26c;
  undefined4 local_268;
  undefined4 local_264;
  int local_260;
  int local_25c;
  int local_258;
  int local_254;
  undefined4 local_250;
  undefined4 local_24c;
  int local_248;
  undefined4 local_244;
  undefined4 local_240;
  undefined4 local_23c;
  undefined4 local_238;
  int local_234;
  int local_230;
  undefined4 local_22c;
  int local_228;
  undefined4 local_224;
  int local_220;
  uint local_21c;
  undefined4 local_218;
  int local_214;
  undefined4 local_210;
  int local_20c;
  int *local_208;
  undefined4 *local_204;
  undefined4 *local_200;
  int local_1fc;
  int *local_1f8;
  uint local_1f4;
  uint local_1f0;
  undefined4 local_1ec;
  undefined4 local_1e8;
  int local_1e4;
  undefined1 **local_1e0;
  int local_1dc;
  undefined4 local_1d8;
  int *local_1d4;
  byte local_1d0 [4];
  undefined1 auStack_1cc [8];
  undefined1 auStack_1c4 [8];
  undefined1 auStack_1bc [8];
  undefined1 auStack_1b4 [8];
  undefined1 auStack_1ac [8];
  undefined4 local_1a4;
  undefined2 local_1a0;
  undefined1 local_19e;
  undefined1 auStack_19c [8];
  int local_194;
  int local_190;
  int local_18c;
  undefined1 auStack_188 [4];
  undefined1 auStack_184 [4];
  undefined1 auStack_180 [8];
  undefined1 auStack_178 [8];
  undefined4 local_170;
  undefined2 local_16c;
  undefined1 local_16a;
  undefined1 auStack_168 [8];
  undefined1 auStack_160 [8];
  int local_158;
  int local_154;
  byte local_150;
  int local_14c;
  undefined4 local_148;
  undefined2 local_144;
  undefined1 local_142;
  undefined1 auStack_140 [8];
  int local_138;
  int local_134;
  undefined4 local_130;
  undefined2 local_12c;
  undefined1 local_12a;
  undefined1 auStack_128 [8];
  int local_120;
  int local_11c;
  undefined4 local_118;
  undefined2 local_114;
  undefined1 local_112;
  undefined1 auStack_110 [8];
  int local_108;
  int local_104;
  undefined4 local_100;
  undefined2 local_fc;
  undefined1 local_fa;
  undefined1 auStack_f8 [4];
  undefined4 local_f4;
  undefined4 local_f0 [2];
  undefined1 auStack_e8 [8];
  int local_e0;
  uint local_dc;
  undefined4 local_d8;
  undefined2 local_d4;
  undefined1 local_d2;
  uint local_c8;
  undefined1 auStack_c4 [12];
  undefined4 local_b8;
  int local_b4;
  byte local_b0;
  int local_ac;
  undefined4 local_a8;
  int local_a4;
  int local_a0;
  undefined4 local_9c;
  int *local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_1d4 = param_1;
  local_9c = param_2;
  local_98 = param_1;
  FUN_000eedb8(param_1,param_2);
  local_1dc = local_1d4[1];
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_000f52e4 + 0xf451a;
  local_1e0 = &local_74;
  local_70 = (DAT_000f52ec | 1) + 0xf4534;
  local_1d8 = 0;
  local_74 = &stack0xfffffff8;
  local_6c = auStack_370;
  __Unwind_SjLj_Register();
  if (local_1dc != 0) {
    local_90 = 0xffffffff;
    local_a0 = FUN_0003c194(local_1d4[4],local_9c);
    if (local_a0 != 0) {
      local_1e4 = FUN_00044900(local_a0);
      if (local_1e4 != 1) {
        if (local_1e4 - 2U < 4) {
          local_90 = 0xffffffff;
          uVar2 = FUN_001003cc(local_a0);
          if ((uVar2 & 1) != 0) {
            local_90 = 0xffffffff;
            FUN_000f31d0(local_1d4[1],local_9c);
            DataMemoryBarrier(0x1b);
            if (((DAT_007feb58 & 1) == 0) &&
               (iVar1 = ___cxa_guard_acquire(&DAT_007feb58), iVar1 != 0)) {
              local_2d4 = auStack_188;
              __ZNSaIcEC1Ev();
              local_90 = 9;
              __ZNSsC1EPKcRKSaIcE(auStack_184,"shield",local_2d4);
              local_90 = 10;
              local_2d8 = FUN_000b2294(PTR_DAT_0074c178,auStack_184);
              local_90 = 0xb;
              __ZNSsD1Ev(auStack_184);
              local_2dc = __ZNSaIcED1Ev(auStack_188);
              DAT_007feb54 = local_2d8;
              ___cxa_guard_release(&DAT_007feb58);
            }
            local_90 = 0xffffffff;
            FUN_000fff8c(local_a0);
            iVar1 = FUN_000f6a80();
            if (iVar1 == DAT_007feb54) {
              local_2e0 = *(code **)(*local_1d4 + 0xec);
              local_2e4 = FUN_00044838(local_a0);
              local_90 = 0xffffffff;
              (*local_2e0)(local_1d4,1,local_2e4);
            }
          }
          local_18c = 0;
          for (local_190 = 0; local_190 < local_1d4[9]; local_190 = local_190 + 1) {
            for (local_194 = 0; local_194 < local_1d4[10]; local_194 = local_194 + 1) {
              local_90 = 0xffffffff;
              local_2ec = local_a0;
              local_2f0 = FUN_00060374(auStack_19c,local_190,local_194);
              local_90 = 0xffffffff;
              uVar2 = FUN_0010c9c4(local_2ec,auStack_19c);
              if ((uVar2 & 1) != 0) {
                local_2fc = local_1d4[1];
                local_2f4 = 0xffffffff;
                local_2f8 = local_190;
                local_300 = local_194;
                FUN_000f11a8(&local_1a0,0xff,0xff,0xff);
                local_1a4 = CONCAT22(CONCAT11(local_1a4._3_1_,local_19e),local_1a0);
                local_90 = local_2f4;
                FUN_000f3048(local_2fc,local_2f8,local_300,local_1a4);
                local_90 = 0xffffffff;
                local_304 = FUN_00040a68(local_1d4[4]);
                FUN_000448cc(auStack_1ac,local_a0);
                local_90 = 0xffffffff;
                iVar1 = FUN_002eb500(local_304,auStack_1ac);
                if (iVar1 == 7) {
                  FUN_000448cc(auStack_1b4,local_a0);
                  local_90 = 0xffffffff;
                  local_308 = FUN_00060374(auStack_1bc,local_190,local_194);
                  uVar2 = FUN_000f6a8c(auStack_1b4,auStack_1bc);
                  if ((uVar2 & 1) != 0) {
                    local_30c = local_1d4[1];
                    local_90 = 0xffffffff;
                    local_310 = FUN_00060374(auStack_1c4,local_190,local_194);
                    local_90 = 0xffffffff;
                    local_314 = 0;
                    FUN_000f3610(local_30c,auStack_1c4,1,DAT_000f52e8);
                  }
                }
              }
              local_320 = local_1d4[4];
              local_31c = *(code **)(*local_1d4 + 0x5c);
              local_90 = 0xffffffff;
              local_318 = local_1d4;
              local_324 = FUN_00060374(auStack_1cc,local_190,local_194);
              local_90 = 0xffffffff;
              local_328 = 0xffffffff;
              local_32c = (*local_31c)(local_318,auStack_1cc);
              local_90 = local_328;
              local_18c = FUN_0003c194(local_320,local_32c);
              if (local_18c != 0) {
                local_1d0[0] = 0;
                local_330 = local_a0;
                local_334 = FUN_00044838(local_18c);
                local_90 = 0xffffffff;
                uVar2 = FUN_0010b54c(local_330,local_334,local_1d0);
                if ((uVar2 & 1) == 0) {
                  if ((local_1d0[0] & 1) == 0) {
                    local_344 = local_a0;
                    local_348 = FUN_00044838(local_18c);
                    local_90 = 0xffffffff;
                    local_34c = 1;
                    uVar2 = FUN_0010c05c(local_344,local_348,1,1);
                    if ((uVar2 & 1) == 0) {
                      local_354 = local_a0;
                      local_358 = FUN_00044838(local_18c);
                      local_90 = 0xffffffff;
                      uVar2 = switchD_0010c7f0::caseD_2(local_354,local_358);
                      if ((uVar2 & 1) == 0) {
                        local_90 = 0xffffffff;
                        local_360 = 0;
                        FUN_0011bcf8(local_18c,0,0);
                      }
                      else {
                        local_90 = 0xffffffff;
                        local_35c = 1;
                        FUN_0011bcf8(local_18c,1,4);
                      }
                    }
                    else {
                      local_90 = 0xffffffff;
                      local_350 = 1;
                      FUN_0011bcf8(local_18c,1,3);
                    }
                  }
                  else {
                    local_90 = 0xffffffff;
                    local_340 = 1;
                    FUN_0011bcf8(local_18c,1,2);
                  }
                }
                else {
                  local_90 = 0xffffffff;
                  local_338 = local_18c;
                  local_33c = FUN_0011bd3c(local_a0,local_18c);
                  local_90 = 0xffffffff;
                  FUN_0011bcf8(local_338,1,local_33c);
                }
              }
            }
          }
          goto LAB_000f525a;
        }
        if (local_1e4 != 9) goto LAB_000f525a;
      }
      iVar1 = FUN_00044900(local_a0);
      if (iVar1 == 9) {
        local_90 = 0xffffffff;
        FUN_000fff8c(local_a0);
        uVar2 = FUN_000f6a4c();
        if ((uVar2 & 1) == 0) goto LAB_000f525a;
      }
      local_90 = 0xffffffff;
      FUN_000fff8c(local_a0);
      local_a4 = FUN_000f6a60();
      local_1e8 = *(undefined4 *)(local_a4 + 4);
      local_a8 = local_1e8;
      switch(local_1e8) {
      case 0:
        local_90 = 0xffffffff;
        local_ac = FUN_000f2ce8(local_1d4);
        if ((local_ac != 0) && (iVar1 = FUN_000f6600(local_ac), iVar1 != 0)) {
          iVar1 = FUN_000440e8(local_1d4[4]);
          local_b0 = iVar1 == 1;
          local_1ec = FUN_000f6600(local_ac);
          local_90 = 0xffffffff;
          FUN_000f660c(auStack_c4,local_1ec);
          local_c8 = 0;
          while( true ) {
            local_90 = 1;
            local_1f0 = local_c8;
            local_1f4 = FUN_000f6624(auStack_c4);
            if (local_1f4 <= local_1f0) break;
            local_90 = 2;
            local_1f8 = (int *)FUN_000f663c(auStack_c4,local_c8);
            if (*local_1f8 != 0) {
              if ((local_b0 & 1) == 0) {
                local_90 = 5;
                local_204 = (undefined4 *)FUN_000f663c(auStack_c4,local_c8);
                local_b4 = *(int *)*local_204;
              }
              else {
                local_1fc = local_1d4[9];
                local_90 = 4;
                local_200 = (undefined4 *)FUN_000f663c(auStack_c4,local_c8);
                local_b4 = (local_1fc - *(int *)*local_200) + -1;
              }
              local_90 = 6;
              local_208 = (int *)FUN_000f663c(auStack_c4,local_c8);
              local_210 = *(undefined4 *)(*local_208 + 4);
              local_20c = local_1d4[1];
              local_90 = 7;
              local_214 = local_b4;
              local_b8 = local_210;
              FUN_000f11a8(&local_d4,0xff,0xff,0xff);
              local_d8 = CONCAT22(CONCAT11(local_d8._3_1_,local_d2),local_d4);
              local_90 = 8;
              FUN_000f3048(local_20c,local_214,local_210,local_d8);
            }
            local_c8 = local_c8 + 1;
          }
          local_90 = 0xffffffff;
          local_218 = FUN_000f6650(auStack_c4);
        }
        local_90 = 0xffffffff;
        FUN_000fff8c(local_a0);
        iVar1 = FUN_000f6a70();
        if (iVar1 != -1) {
          local_dc = 0;
          while( true ) {
            local_21c = local_dc;
            uVar2 = FUN_00043de4(local_1d4 + 5);
            if (uVar2 <= local_21c) break;
            local_220 = local_1d4[4];
            puVar3 = (undefined4 *)FUN_00043dfc(local_1d4 + 5,local_dc);
            local_224 = *puVar3;
            local_90 = 0xffffffff;
            local_e0 = FUN_0003c194(local_220,local_224);
            if (local_e0 != 0) {
              local_228 = local_a0;
              FUN_000448cc(auStack_e8,local_e0);
              local_90 = 0xffffffff;
              uVar2 = FUN_0010ad2c(local_228,auStack_e8);
              if ((uVar2 & 1) != 0) {
                local_230 = local_1d4[1];
                local_22c = 0xffffffff;
                FUN_000448cc(local_f0,local_e0);
                local_234 = local_e0;
                local_238 = local_f0[0];
                FUN_000448cc(auStack_f8,local_e0);
                local_23c = 0xff;
                local_240 = local_f4;
                FUN_000f11a8(&local_fc,0xff,0xff);
                local_100 = CONCAT22(CONCAT11(local_100._3_1_,local_fa),local_fc);
                local_90 = local_22c;
                FUN_000f3048(local_230,local_238,local_240,local_100);
                local_90 = 0xffffffff;
                local_244 = 1;
                FUN_0011bcf8(local_e0,1,4);
              }
            }
            local_dc = local_dc + 1;
          }
        }
        break;
      case 1:
        local_14c = 0;
        local_150 = 0;
        for (local_154 = 0; local_154 < local_1d4[9]; local_154 = local_154 + 1) {
          for (local_158 = 0; local_158 < local_1d4[10]; local_158 = local_158 + 1) {
            local_298 = local_1d4[4];
            local_294 = *(code **)(*local_1d4 + 0x5c);
            local_90 = 0xffffffff;
            local_290 = local_1d4;
            local_29c = FUN_00060374(auStack_160,local_154,local_158);
            local_90 = 0xffffffff;
            local_2a0 = 0xffffffff;
            local_2a4 = (*local_294)(local_290,auStack_160);
            local_90 = local_2a0;
            local_14c = FUN_0003c194(local_298,local_2a4);
            if (local_14c != 0) {
              local_150 = 0;
              local_90 = 0xffffffff;
              FUN_000fff8c(local_a0);
              iVar1 = FUN_000447d0();
              if (iVar1 == 1) {
LAB_000f4bd8:
                local_90 = 0xffffffff;
                uVar2 = FUN_0010b32c(local_14c,local_9c);
                if ((uVar2 & 1) == 0) goto LAB_000f4ce8;
              }
              else {
                local_90 = 0xffffffff;
                FUN_000fff8c(local_a0);
                iVar1 = FUN_000447d0();
                if (iVar1 == 2) goto LAB_000f4bd8;
              }
              local_90 = 0xffffffff;
              FUN_000fff8c(local_a0);
              iVar1 = FUN_000447d0();
              if (iVar1 == 3) {
                local_90 = 0xffffffff;
                local_2a8 = local_a0;
                local_2ac = FUN_00060374(auStack_168,local_154,local_158);
                local_90 = 0xffffffff;
                uVar2 = FUN_0010a9fc(local_2a8,auStack_168);
                if ((uVar2 & 1) == 0) goto LAB_000f4ce8;
              }
              if ((*(byte *)(local_a4 + 0xc) & 0xf) >> 3 != 0) {
                local_150 = 1;
              }
              local_2b8 = local_1d4[1];
              local_2b0 = 0xffffffff;
              local_2b4 = local_154;
              local_2bc = local_158;
              FUN_000f11a8(&local_16c,0xff,0xff,0xff);
              local_170 = CONCAT22(CONCAT11(local_170._3_1_,local_16a),local_16c);
              local_90 = local_2b0;
              FUN_000f3048(local_2b8,local_2b4,local_2bc,local_170);
              if ((local_150 & 1) != 0) {
                local_90 = 0xffffffff;
                local_2c0 = 1;
                FUN_0011bcf8(local_14c,1,0);
              }
            }
LAB_000f4ce8:
          }
        }
        break;
      case 2:
        local_90 = 0xffffffff;
        FUN_000fff8c(local_a0);
        iVar1 = FUN_000447d0();
        if (iVar1 == 3) {
          for (local_11c = 0; local_11c < local_1d4[9]; local_11c = local_11c + 1) {
            for (local_120 = 0; local_120 < local_1d4[10]; local_120 = local_120 + 1) {
              local_90 = 0xffffffff;
              local_260 = local_a0;
              local_264 = FUN_00060374(auStack_128,local_11c,local_120);
              local_90 = 0xffffffff;
              uVar2 = FUN_0010a9fc(local_260,auStack_128);
              if ((uVar2 & 1) != 0) {
                local_270 = local_1d4[1];
                local_268 = 0xffffffff;
                local_26c = local_11c;
                local_274 = local_120;
                FUN_000f11a8(&local_12c,0xff,0xff,0xff);
                local_130 = CONCAT22(CONCAT11(local_130._3_1_,local_12a),local_12c);
                local_90 = local_268;
                FUN_000f3048(local_270,local_26c,local_274,local_130);
              }
            }
          }
        }
        else {
          for (local_134 = 0; local_134 < local_1d4[9]; local_134 = local_134 + 1) {
            for (local_138 = 0; local_138 < local_1d4[10]; local_138 = local_138 + 1) {
              local_90 = 0xffffffff;
              local_278 = local_a0;
              local_27c = FUN_00060374(auStack_140,local_134,local_138);
              local_90 = 0xffffffff;
              uVar2 = FUN_0010ad2c(local_278,auStack_140);
              if ((uVar2 & 1) != 0) {
                local_288 = local_1d4[1];
                local_280 = 0xffffffff;
                local_284 = local_134;
                local_28c = local_138;
                FUN_000f11a8(&local_144,0xff,0xff,0xff);
                local_148 = CONCAT22(CONCAT11(local_148._3_1_,local_142),local_144);
                local_90 = local_280;
                FUN_000f3048(local_288,local_284,local_28c,local_148);
              }
            }
          }
        }
        break;
      case 3:
        for (local_104 = 0; local_104 < local_1d4[9]; local_104 = local_104 + 1) {
          for (local_108 = 0; local_108 < local_1d4[10]; local_108 = local_108 + 1) {
            local_90 = 0xffffffff;
            local_248 = local_a0;
            local_24c = FUN_00060374(auStack_110,local_104,local_108);
            local_90 = 0xffffffff;
            uVar2 = FUN_0010ad2c(local_248,auStack_110);
            if ((uVar2 & 1) != 0) {
              local_258 = local_1d4[1];
              local_250 = 0xffffffff;
              local_254 = local_104;
              local_25c = local_108;
              FUN_000f11a8(&local_114,0xff,0xff,0xff);
              local_118 = CONCAT22(CONCAT11(local_118._3_1_,local_112),local_114);
              local_90 = local_250;
              FUN_000f3048(local_258,local_254,local_25c,local_118);
            }
          }
        }
        break;
      default:
        local_90 = 0xffffffff;
        uVar4 = __ZStlsISt11char_traitsIcEERSt13basic_ostreamIcT_ES5_PKc
                          (PTR___ZSt4cout_0074c194,"UNIMPLEMENTED DEPLOY TYPE");
        local_90 = 0xffffffff;
        local_2c4 = __ZNSolsEPFRSoS_E(uVar4,
                                      PTR___ZSt4endlIcSt11char_traitsIcEERSt13basic_ostreamIT_T0_ES6__0074c198
                                     );
        local_2c8 = local_1d4[1];
        local_90 = 0xffffffff;
        local_2cc = FUN_00060374(auStack_178,0);
        local_90 = 0xffffffff;
        local_2d0 = FUN_00060374(auStack_180,local_1d4[9] + -1,local_1d4[10] + -1);
        local_90 = 0xffffffff;
        FUN_000f2fd0(local_2c8,auStack_178,auStack_180);
      }
    }
  }
LAB_000f525a:
  __Unwind_SjLj_Unregister(auStack_94);
  return;
}



// ==== 0031631c  size=1157  class=[ActionLinkEntities]  FUN_0031631c ====

void FUN_0031631c(int param_1,undefined4 param_2)

{
  int *piVar1;
  int iVar2;
  undefined4 uVar3;
  undefined8 *puVar4;
  float fVar5;
  float *pfVar6;
  float fVar7;
  float fVar8;
  float fVar9;
  undefined8 uVar10;
  undefined8 uVar11;
  undefined1 auStack_7c [8];
  float local_74;
  float local_70;
  float local_6c;
  float local_68;
  float local_64;
  float local_60;
  float local_5c;
  float local_58;
  int *local_54;
  float local_50;
  undefined8 local_4c;
  undefined8 local_44;
  undefined4 local_3c;
  undefined4 local_38;
  float local_34;
  float local_30;
  int *local_2c;
  undefined4 local_28;
  int local_24;
  
  if ((((*(int *)(param_1 + 0x2c) != 0) && (*(int *)(param_1 + 0x30) != 0)) &&
      (local_28 = param_2, local_24 = param_1, iVar2 = FUN_001016f8(*(undefined4 *)(param_1 + 0x2c))
      , iVar2 != 0)) && (iVar2 = FUN_001016f8(*(undefined4 *)(param_1 + 0x30)), iVar2 != 0)) {
    local_2c = (int *)FUN_001016f8(*(undefined4 *)(param_1 + 0x2c));
    piVar1 = (int *)(*(int *)(param_1 + 0x2c) + 0x18);
    (**(code **)(*piVar1 + 0x20))(&local_34,piVar1);
    uVar3 = FUN_00101234(*(undefined4 *)(param_1 + 0x2c));
    FUN_00157dc8(&local_3c,uVar3,*(undefined4 *)(param_1 + 0x34),0xffffffff,0xbf800000,1);
    puVar4 = (undefined8 *)(**(code **)(*local_2c + 0x80))();
    local_44 = *puVar4;
    puVar4 = (undefined8 *)(**(code **)(*local_2c + 0x8c))();
    local_4c = *puVar4;
    fVar5 = (float)(**(code **)(*local_2c + 0x28))();
    local_50 = 1.0;
    if ((int)((uint)(fVar5 < 0.0) << 0x1f) < 0) {
      local_50 = -1.0;
    }
    uVar10 = FloatVectorMult(CONCAT44(0x3f800000,(float)local_44),
                             CONCAT44(0x3f800000,(float)local_4c),2,0x20);
    uVar10 = FloatVectorSub(CONCAT44(0x3f800000,local_3c),CONCAT44(0x3f800000,(int)uVar10),2,0x20);
    uVar10 = FloatVectorMult(CONCAT44(0x3f800000,(int)uVar10),CONCAT44(0x3f800000,local_50),2,0x20);
    uVar10 = FloatVectorAdd(CONCAT44(0x3f800000,local_34),CONCAT44(0x3f800000,(int)uVar10),2);
    local_34 = (float)uVar10;
    uVar10 = FloatVectorAdd(CONCAT44(0x3f800000,local_30),CONCAT44(0x3f800000,local_38),2);
    uVar11 = FloatVectorMult(CONCAT44(0x3f800000,local_44._4_4_),CONCAT44(0x3f800000,local_4c._4_4_)
                             ,2,0x20);
    uVar10 = FloatVectorSub(CONCAT44(0x3f800000,(int)uVar10),CONCAT44(0x3f800000,(int)uVar11),2,0x20
                           );
    local_30 = (float)uVar10;
    local_54 = (int *)FUN_001016f8(*(undefined4 *)(param_1 + 0x30));
    piVar1 = (int *)(*(int *)(param_1 + 0x30) + 0x18);
    (**(code **)(*piVar1 + 0x20))(&local_5c,piVar1);
    uVar3 = FUN_00101234(*(undefined4 *)(param_1 + 0x30));
    FUN_00157dc8(&local_64,uVar3,*(undefined4 *)(param_1 + 0x38),0xffffffff,0xbf800000,1);
    puVar4 = (undefined8 *)(**(code **)(*local_54 + 0x80))();
    local_44 = *puVar4;
    puVar4 = (undefined8 *)(**(code **)(*local_54 + 0x8c))();
    local_4c = *puVar4;
    FUN_0020df1c(&local_6c,0,0x41a00000);
    fVar5 = (float)(**(code **)(*local_54 + 0x28))();
    local_50 = 1.0;
    if ((int)((uint)(fVar5 < 0.0) << 0x1f) < 0) {
      local_50 = -1.0;
    }
    local_5c = local_5c + ((local_64 + local_6c) - (float)local_44 * (float)local_4c) * local_50;
    local_58 = ((local_58 + local_60) - local_44._4_4_ * local_4c._4_4_) + local_68;
    FUN_0020df1c(&local_74,local_5c - local_34,local_58 - local_30);
    FUN_0020df1c(auStack_7c,local_34 + local_74 * 0.5,local_30 + local_70 * 0.5);
    fVar5 = (float)FUN_000f66a4(local_70,local_74);
    fVar8 = (DAT_003167a8 - fVar5) * DAT_003167a4;
    fVar5 = (float)FUN_00153c94(local_74 * local_74 + local_70 * local_70);
    fVar7 = *(float *)(param_1 + 0x3c);
    pfVar6 = (float *)(**(code **)(**(int **)(param_1 + 0x18) + 0x8c))(*(int **)(param_1 + 0x18));
    fVar9 = *pfVar6;
    (**(code **)(**(int **)(param_1 + 0x18) + 0x4c))(*(int **)(param_1 + 0x18),auStack_7c);
    (**(code **)(**(int **)(param_1 + 0x18) + 0x24))(*(int **)(param_1 + 0x18),fVar8);
    (**(code **)(**(int **)(param_1 + 0x18) + 0x2c))
              (*(int **)(param_1 + 0x18),(fVar5 + fVar7 * 2.0) / fVar9);
    (**(code **)(**(int **)(param_1 + 0x18) + 0x34))(*(int **)(param_1 + 0x18),0x3f800000);
  }
  return;
}



// ==== 0003ac38  size=1088  class=[Game]  FUN_0003ac38 ====

uint FUN_0003ac38(int param_1,undefined4 param_2,byte param_3)

{
  uint uVar1;
  undefined4 *puVar2;
  undefined4 uVar3;
  undefined1 auStack_230 [20];
  uint local_21c;
  undefined4 local_218;
  undefined4 local_214;
  undefined4 local_210;
  undefined4 local_20c;
  undefined4 local_208;
  undefined4 local_204;
  undefined4 local_200;
  undefined1 *local_1fc;
  undefined4 local_1f8;
  undefined4 local_1f4;
  undefined4 local_1f0;
  undefined4 local_1ec;
  undefined1 *local_1e8;
  undefined1 *local_1e4;
  undefined4 local_1e0;
  undefined4 local_1dc;
  undefined4 local_1d8;
  code *local_1d4;
  int *local_1d0;
  undefined4 local_1cc;
  code *local_1c8;
  undefined4 local_1c4;
  int *local_1c0;
  uint local_1bc;
  undefined4 local_1b8;
  code *local_1b4;
  int *local_1b0;
  undefined4 local_1ac;
  undefined4 local_1a8;
  undefined1 **local_1a4;
  uint local_1a0;
  int local_19c;
  undefined1 auStack_198 [12];
  undefined1 auStack_18c [8];
  undefined1 auStack_184 [180];
  undefined1 auStack_d0 [8];
  byte local_c8;
  undefined1 auStack_c4 [8];
  byte local_bc;
  uint local_b8;
  undefined1 auStack_b4 [8];
  byte local_ac;
  byte local_a8;
  byte local_a4;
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
  
  local_a4 = param_3 & 1;
  local_19c = param_1;
  local_a0 = param_2;
  local_9c = param_1;
  local_1a0 = FUN_00043cf8(param_1 + 0x14,param_2);
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_0003b0e4 + 0x3ac8a;
  local_1a4 = &local_74;
  local_70 = (DAT_0003b0ec | 1) + 0x3aca2;
  local_1a8 = 0;
  local_74 = &stack0xfffffff8;
  local_6c = auStack_230;
  __Unwind_SjLj_Register(auStack_94);
  if ((local_1a0 & 1) == 0) {
    local_98 = 0;
  }
  else {
    local_a8 = 1;
    if (*(int *)(local_19c + 0x80) != 0) {
      local_1b0 = *(int **)(local_19c + 0x80);
      local_1b4 = *(code **)(*local_1b0 + 0x10);
      local_90 = 0xffffffff;
      local_1ac = 0x19;
      local_1b8 = FUN_0020df1c(auStack_b4,0x41c80000,0x41c80000);
      local_90 = 0xffffffff;
      local_ac = (*local_1b4)(local_1b0,auStack_b4);
      local_ac = local_ac & 1;
      if (local_ac == 0) {
        local_a8 = 0;
      }
    }
    local_b8 = 0;
    while( true ) {
      local_1bc = local_b8;
      uVar1 = FUN_00043b78(local_19c + 0x30);
      if (uVar1 <= local_1bc) break;
      puVar2 = (undefined4 *)FUN_00043b90(local_19c + 0x30,local_b8);
      local_1c0 = (int *)*puVar2;
      local_1c8 = *(code **)(*local_1c0 + 0x10);
      local_90 = 0xffffffff;
      local_1c4 = 0;
      local_1cc = FUN_0020df1c(auStack_c4,DAT_0003b0e8,DAT_0003b0e8);
      local_90 = 0xffffffff;
      local_bc = (*local_1c8)(local_1c0,auStack_c4);
      local_bc = local_bc & 1;
      if (local_bc == 0) {
        local_a8 = 0;
      }
      local_90 = 0xffffffff;
      FUN_0003b0f0(local_19c);
      local_b8 = local_b8 + 1;
    }
    if (*(int *)(local_19c + 0x84) != 0) {
      local_1d0 = *(int **)(local_19c + 0x84);
      local_1d4 = *(code **)(*local_1d0 + 0x10);
      local_90 = 0xffffffff;
      local_1d8 = FUN_00262f00(PTR_DAT_0074c174);
      local_90 = 0xffffffff;
      uVar3 = FUN_00263074(local_1d8,PTR_DAT_0074c174);
      local_90 = 0xffffffff;
      local_1dc = FUN_0020df1c(auStack_d0,local_1d8,uVar3);
      local_90 = 0xffffffff;
      local_c8 = (*local_1d4)(local_1d0,auStack_d0);
      local_c8 = local_c8 & 1;
      if (local_c8 == 0) {
        local_a8 = 0;
      }
    }
    if ((local_a4 & 1) == 0) {
      local_90 = 0xffffffff;
      FUN_0003b180(local_19c);
      local_90 = 0xffffffff;
      FUN_0003b2e0(local_19c);
      uVar1 = FUN_00043d4c();
      if ((uVar1 & 1) != 0) {
        local_1e0 = FUN_00043d60(0x10,8);
        local_90 = 0xffffffff;
        local_1e4 = auStack_18c;
        __ZNSt18basic_stringstreamIcSt11char_traitsIcESaIcEEC1ESt13_Ios_Openmode
                  (local_1e4,local_1e0);
        local_1e8 = local_1e4 + 8;
        local_90 = 1;
        local_1ec = FUN_0003b2f8(local_19c);
        local_90 = 2;
        local_1f0 = FUN_00043d70(local_1ec);
        local_90 = 3;
        local_1f4 = __ZStlsIcSt11char_traitsIcESaIcEERSt13basic_ostreamIT_T0_ES7_RKSbIS4_S5_T1_E
                              (local_1e8,local_1f0);
        local_90 = 4;
        local_1f8 = __ZStlsISt11char_traitsIcEERSt13basic_ostreamIcT_ES5_PKc
                              (auStack_184,"\nreached ");
        local_1fc = auStack_184;
        local_90 = 5;
        local_200 = FUN_00043d7c(PTR_DAT_0074c188);
        local_90 = 6;
        local_204 = __ZNSolsEi(local_1fc,local_200);
        local_90 = 7;
        local_208 = __ZStlsISt11char_traitsIcEERSt13basic_ostreamIcT_ES5_PKc
                              (auStack_184," points!\nYou get one last turn!");
        local_20c = *(undefined4 *)PTR_DAT_0074c17c;
        local_90 = 8;
        __ZNKSt18basic_stringstreamIcSt11char_traitsIcESaIcEE3strEv(auStack_198,auStack_18c);
        local_90 = 9;
        local_210 = __ZNKSs5c_strEv(auStack_198);
        local_90 = 10;
        FUN_000e0674(local_20c,local_210);
        local_90 = 0xb;
        __ZNSsD1Ev(auStack_198);
        local_90 = 0xffffffff;
        local_214 = __ZNSt18basic_stringstreamIcSt11char_traitsIcESaIcEED1Ev(auStack_18c);
      }
    }
    if ((local_a4 & 1) != 0) {
      local_90 = 0xffffffff;
      uVar3 = FUN_002555f8();
      local_90 = 0xffffffff;
      local_218 = 1;
      FUN_00255d78(uVar3,local_19c + 0x1c,3,1);
    }
    local_98 = local_a8 & 1;
  }
  local_21c = (uint)local_98;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_21c & 1;
}



// ==== 0003b440  size=983  class=[Game]  FUN_0003b440 ====

char FUN_0003b440(int *param_1,undefined4 param_2,undefined4 param_3)

{
  char cVar1;
  undefined4 uVar2;
  float fVar3;
  int iVar4;
  uint uVar5;
  uint uVar6;
  int *piVar7;
  float *pfVar8;
  float extraout_s0;
  float extraout_s0_00;
  float extraout_s0_01;
  double dVar9;
  int *local_5c;
  float local_54;
  float local_50;
  int *local_4c;
  uint local_48;
  int *local_44;
  float local_40;
  float local_3c;
  float local_38;
  float local_34;
  undefined4 local_30;
  undefined4 local_2c;
  float local_28;
  float local_24;
  undefined1 auStack_20 [8];
  undefined4 local_18;
  undefined4 local_14;
  int *local_10;
  char local_c;
  
  local_18 = param_3;
  local_14 = param_2;
  local_10 = param_1;
  uVar2 = FUN_00043dcc(param_2);
  FUN_00043db8(auStack_20,param_2,uVar2);
  uVar2 = FUN_001ff628();
  FUN_00200e70(&local_28,uVar2,auStack_20);
  local_2c = DAT_0003b820;
  local_30 = 0x41700000;
  if ((((param_1[0x2ab] == 0) ||
       (dVar9 = (double)FUN_0027f9d0(), DAT_0003b818 < dVar9 - (double)(float)param_1[0x2ae])) ||
      (fVar3 = (float)FUN_0024c918(&local_28,param_1 + 0x2ac), 15.0 < fVar3)) ||
     (iVar4 = FUN_0003b830(param_1,&local_28), iVar4 != param_1[0x2ab])) {
    iVar4 = FUN_0003b830(param_1,&local_28);
    param_1[0x2ab] = iVar4;
    if (param_1[0x2ab] != 0) {
      param_1[0x2ac] = (int)local_28;
      param_1[0x2ad] = (int)local_24;
      dVar9 = (double)FUN_0027f9d0();
      param_1[0x2ae] = (int)(float)dVar9;
    }
    if (((param_1[0x29d] == 1) && (param_1[0x29e] == 3)) && (param_1[0x298] != 0)) {
      FUN_0003bbf0(param_1,0);
      local_c = '\x01';
    }
    else {
      local_34 = DAT_0003b828;
      FUN_0020e038(DAT_0003b828,&local_3c);
      local_40 = DAT_0003b824;
      local_44 = (int *)0x0;
      fVar3 = DAT_0003b824;
      for (local_48 = 0; uVar6 = local_48, uVar5 = FUN_00043bb8(fVar3,param_1 + 0x295),
          uVar6 < uVar5; local_48 = local_48 + 1) {
        local_4c = (int *)FUN_00043bd0(param_1 + 0x295,local_48);
        local_4c = (int *)*local_4c;
        fVar3 = extraout_s0;
        if (((local_4c != (int *)0x0) &&
            (iVar4 = FUN_001016f8(local_4c), fVar3 = extraout_s0_00, iVar4 != 0)) &&
           (uVar6 = FUN_00101380(local_4c), fVar3 = extraout_s0_01, (uVar6 & 1) != 0)) {
          piVar7 = (int *)FUN_001016f8(local_4c);
          pfVar8 = (float *)(**(code **)(*piVar7 + 0x48))();
          fVar3 = *pfVar8 - local_28;
          piVar7 = (int *)FUN_001016f8(local_4c);
          iVar4 = (**(code **)(*piVar7 + 0x48))();
          FUN_0020df1c(&local_54,fVar3,*(float *)(iVar4 + 4) - local_24);
          local_3c = local_54;
          local_38 = local_50;
          local_40 = local_54 * local_54 + local_50 * local_50;
          fVar3 = DAT_0003b82c;
          if ((local_40 <= DAT_0003b82c) &&
             (fVar3 = local_40, (int)((uint)(local_40 < local_34) << 0x1f) < 0)) {
            local_44 = local_4c;
            local_34 = local_40;
          }
        }
      }
      cVar1 = '\0';
      uVar6 = FUN_00043c90(PTR_DAT_0074c188);
      if ((uVar6 & 1) == 0) {
        local_5c = (int *)param_1[0x20];
      }
      else {
        FUN_0003b2e0(param_1);
        local_5c = (int *)FUN_00043dd8();
      }
      if ((local_44 == (int *)0x0) ||
         (uVar6 = (**(code **)(*local_44 + 0x14))(local_44,local_14,local_18), (uVar6 & 1) == 0)) {
        if (((*(byte *)(param_1 + 0x29a) & 1) == 0) &&
           (uVar6 = (**(code **)(*local_5c + 0x34))(local_5c,&local_28), (uVar6 & 1) != 0)) {
          FUN_000dd018(*(undefined4 *)PTR_DAT_0074c17c);
          cVar1 = '\x01';
        }
      }
      else {
        param_1[0x298] = (int)local_44;
        cVar1 = '\x01';
        dVar9 = (double)FUN_0027f9d0();
        param_1[0x2ae] = (int)(float)dVar9;
      }
      if (cVar1 != '\0') {
        FUN_000d5fa0(*(undefined4 *)PTR_DAT_0074c17c);
      }
      local_c = cVar1;
      if (param_1[0x298] != 0) {
        FUN_0003bc04(param_1,1);
      }
    }
  }
  else {
    (**(code **)(*(int *)param_1[0x2ab] + 0x10))((int *)param_1[0x2ab]);
    (**(code **)(*param_1 + 0x2c))(param_1,local_14,local_18);
    local_c = '\x01';
  }
  return local_c;
}



// ==== 000413f8  size=855  class=[Game]  FUN_000413f8 ====

void FUN_000413f8(undefined4 param_1)

{
  int iVar1;
  int iVar2;
  char *pcVar3;
  int local_10;
  undefined4 local_c;
  
  local_c = param_1;
  FUN_001d94d8(PTR_DAT_0074c170,0x1e,1);
  FUN_001d94d8(PTR_DAT_0074c170,0x1f,1);
  local_10 = 0;
  iVar1 = FUN_00040c98(param_1,&local_10);
  if (local_10 == 1) {
    FUN_001d8f50(PTR_DAT_0074c170,10,0);
  }
  else if (local_10 == 2) {
    FUN_001d8f50(PTR_DAT_0074c170,0xb,0);
  }
  if (-1 < iVar1) {
    FUN_0003b2e0(param_1);
    iVar1 = FUN_00137360();
    FUN_0003b2e0(param_1);
    iVar2 = FUN_001373d4();
    if (iVar1 == iVar2) {
      FUN_001d8f50(PTR_DAT_0074c170,0xe,0);
    }
  }
  iVar1 = FUN_0003db84(param_1);
  if ((iVar1 != 0) && (iVar1 = FUN_000452cc(iVar1), iVar1 != 0)) {
    FUN_001d8f50(PTR_DAT_0074c170,0xc,0);
  }
  iVar1 = FUN_0003f0d8(param_1);
  if (iVar1 != 0) {
    FUN_000452d8(iVar1);
    pcVar3 = (char *)__ZNKSs5c_strEv();
    iVar2 = _strcasecmp(pcVar3,"humans");
    if (iVar2 == 0) {
      FUN_001d8f50(PTR_DAT_0074c170,0x11,0);
      FUN_001d94d8(PTR_DAT_0074c170,0x12,1);
    }
    else {
      FUN_000452d8(iVar1);
      pcVar3 = (char *)__ZNKSs5c_strEv();
      iVar2 = _strcasecmp(pcVar3,"darkelves");
      if (iVar2 == 0) {
        FUN_001d8f50(PTR_DAT_0074c170,0x18,0);
        FUN_001d94d8(PTR_DAT_0074c170,0x19,1);
      }
      else {
        FUN_000452d8(iVar1);
        pcVar3 = (char *)__ZNKSs5c_strEv();
        iVar2 = _strcasecmp(pcVar3,"dwarves");
        if (iVar2 == 0) {
          FUN_001d8f50(PTR_DAT_0074c170,0x21,0);
          FUN_001d94d8(PTR_DAT_0074c170,0x27,1);
        }
        else {
          FUN_000452d8(iVar1);
          pcVar3 = (char *)__ZNKSs5c_strEv();
          iVar2 = _strcasecmp(pcVar3,"orcs");
          if (iVar2 == 0) {
            FUN_001d8f50(PTR_DAT_0074c170,0x28,0);
            FUN_001d94d8(PTR_DAT_0074c170,0x2e,1);
          }
          else {
            FUN_000452d8(iVar1);
            pcVar3 = (char *)__ZNKSs5c_strEv();
            iVar2 = _strcasecmp(pcVar3,"tf2a");
            if (iVar2 == 0) {
              FUN_001d8f50(PTR_DAT_0074c170,0x2f,0);
              FUN_001d94d8(PTR_DAT_0074c170,0x35,1);
            }
            else {
              FUN_000452d8(iVar1);
              pcVar3 = (char *)__ZNKSs5c_strEv();
              iVar1 = _strcasecmp(pcVar3,"shaolin");
              if (iVar1 == 0) {
                FUN_001d8f50(PTR_DAT_0074c170,0x3d,0);
                FUN_001d94d8(PTR_DAT_0074c170,0x3e,1);
              }
            }
          }
        }
      }
    }
  }
  FUN_001dbf0c(PTR_DAT_0074c180);
  return;
}



// ==== 000f56dc  size=771  class=[GameBoard]  FUN_000f56dc ====

uint FUN_000f56dc(int *param_1,undefined4 param_2,undefined4 param_3,int param_4)

{
  int iVar1;
  undefined1 auStack_120 [8];
  uint local_118;
  int *local_114;
  undefined4 local_110;
  undefined4 local_10c;
  int *local_108;
  undefined4 local_104;
  undefined4 local_100;
  undefined4 local_fc;
  undefined4 local_f8;
  int *local_f4;
  undefined4 local_f0;
  undefined4 local_ec;
  int local_e8;
  int local_e4;
  undefined1 **local_e0;
  undefined4 local_dc;
  int local_d8;
  int *local_d4;
  byte local_d0;
  byte local_c4;
  int local_c0;
  int local_bc;
  byte local_b8;
  int *local_b4;
  undefined4 local_b0;
  int local_ac;
  undefined4 local_a8;
  undefined4 local_a4;
  int *local_a0;
  byte local_9c;
  int *local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = auStack_120;
  local_d8 = param_1[4];
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_000f5a14 + 0xf5720;
  local_e0 = &local_74;
  local_70 = (DAT_000f5a18 | 1) + 0xf5736;
  local_dc = 0;
  local_d4 = param_1;
  local_ac = param_4;
  local_a8 = param_3;
  local_a4 = param_2;
  local_a0 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  if ((local_d8 == 0) || (iVar1 = FUN_000f6ac8(local_d4[4]), iVar1 == 0)) {
    local_9c = 0;
  }
  else {
    local_b0 = FUN_000f6ac8(local_d4[4]);
    local_b4 = (int *)0x0;
    local_b8 = 0;
    local_bc = 0;
    while( true ) {
      local_90 = 0xffffffff;
      local_e4 = local_bc;
      iVar1 = (**(code **)(*local_d4 + 0x4c))(local_d4);
      if (iVar1 <= local_e4) break;
      local_90 = 0xffffffff;
      local_e8 = 0;
      local_c0 = (**(code **)(*local_d4 + 0x50))(local_d4,local_bc);
      if ((local_c0 != local_e8) &&
         ((local_ac < 0 || (iVar1 = FUN_0004403c(local_c0), iVar1 == local_ac)))) {
        local_c4 = 0;
        local_ec = local_b0;
        local_f0 = FUN_00044838(local_c0);
        local_90 = 0xffffffff;
        local_b4 = (int *)FUN_0014d86c(local_ec,local_f0);
        if (local_b4 == (int *)0x0) {
          local_90 = 0xffffffff;
          local_f4 = (int *)__Znwm(0xd8);
          local_90 = 1;
          local_98 = local_f4;
          local_f8 = FUN_00044838(local_c0);
          local_90 = 2;
          FUN_0013e01c(local_f4,local_f8);
          local_b4 = local_f4;
          local_c4 = 1;
        }
        local_90 = 0xffffffff;
        local_fc = 0;
        local_d0 = FUN_00115460(local_c0,local_a4,local_a8,0);
        local_d0 = local_d0 & 1;
        if (local_d0 == 0) {
          if (((local_c4 & 1) != 0) && (local_114 = local_b4, local_b4 != (int *)0x0)) {
            local_90 = 0xffffffff;
            (**(code **)(*local_b4 + 4))(local_b4);
          }
        }
        else {
          local_b8 = 1;
          if ((local_c4 & 1) != 0) {
            local_100 = local_b0;
            local_104 = FUN_00044838(local_c0);
            local_90 = 0xffffffff;
            iVar1 = FUN_0014d86c(local_100,local_104);
            if (iVar1 != 0) {
              local_108 = local_b4;
              if (local_b4 != (int *)0x0) {
                local_90 = 0xffffffff;
                (**(code **)(*local_b4 + 4))(local_b4);
              }
              local_10c = local_b0;
              local_110 = FUN_00044838(local_c0);
              local_90 = 0xffffffff;
              FUN_0014d86c(local_10c,local_110);
              local_90 = 0xffffffff;
              FUN_0013e03c();
              goto LAB_000f59a4;
            }
          }
          local_90 = 0xffffffff;
          FUN_0013e03c(local_b4);
          local_90 = 0xffffffff;
          FUN_001528c0(local_b0,local_b4);
        }
      }
LAB_000f59a4:
      local_bc = local_bc + 1;
    }
    local_9c = local_b8 & 1;
  }
  local_118 = (uint)local_9c;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_118 & 1;
}



// ==== 000f5d40  size=768  class=[GameBoard]  FUN_000f5d40 ====

uint FUN_000f5d40(int *param_1,undefined4 param_2)

{
  int iVar1;
  undefined1 auStack_110 [4];
  uint local_10c;
  int *local_108;
  undefined4 local_104;
  int local_100;
  int *local_fc;
  undefined4 local_f8;
  int local_f4;
  undefined4 local_f0;
  int *local_ec;
  undefined4 local_e8;
  int local_e4;
  int local_e0;
  int local_dc;
  undefined1 **local_d8;
  undefined4 local_d4;
  int local_d0;
  int *local_cc;
  byte local_c8;
  byte local_bc;
  int local_b8;
  int local_b4;
  byte local_b0;
  int *local_ac;
  int local_a8;
  undefined4 local_a4;
  int *local_a0;
  byte local_9c;
  int *local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = auStack_110;
  local_d0 = param_1[4];
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_000f6074 + 0xf5d7a;
  local_d8 = &local_74;
  local_70 = (DAT_000f6078 | 1) + 0xf5d92;
  local_d4 = 0;
  local_cc = param_1;
  local_a4 = param_2;
  local_a0 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  if (local_d0 == 0) {
    local_9c = 0;
  }
  else {
    local_a8 = FUN_000f6ac8(local_cc[4]);
    if (local_a8 == 0) {
      local_90 = 0xffffffff;
      local_a8 = FUN_0003c8f4(local_cc[4]);
    }
    if (local_a8 == 0) {
      local_9c = 0;
    }
    else {
      local_ac = (int *)0x0;
      local_b0 = 0;
      local_b4 = 0;
      while( true ) {
        local_90 = 0xffffffff;
        local_dc = local_b4;
        iVar1 = (**(code **)(*local_cc + 0x4c))(local_cc);
        if (iVar1 <= local_dc) break;
        local_90 = 0xffffffff;
        local_e0 = 0;
        local_b8 = (**(code **)(*local_cc + 0x50))(local_cc,local_b4);
        if (local_b8 != local_e0) {
          local_bc = 0;
          local_e4 = local_a8;
          local_e8 = FUN_00044838(local_b8);
          local_90 = 0xffffffff;
          local_ac = (int *)FUN_0014d86c(local_e4,local_e8);
          if (local_ac == (int *)0x0) {
            local_90 = 0xffffffff;
            local_ec = (int *)__Znwm(0xd8);
            local_90 = 1;
            local_98 = local_ec;
            local_f0 = FUN_00044838(local_b8);
            local_90 = 2;
            FUN_0013e01c(local_ec,local_f0);
            local_ac = local_ec;
            local_bc = 1;
          }
          local_90 = 0xffffffff;
          local_c8 = FUN_0011bfd8(local_b8,local_a4);
          local_c8 = local_c8 & 1;
          if (local_c8 == 0) {
            if (((local_bc & 1) != 0) && (local_108 = local_ac, local_ac != (int *)0x0)) {
              local_90 = 0xffffffff;
              (**(code **)(*local_ac + 4))(local_ac);
            }
          }
          else {
            local_b0 = 1;
            if ((local_bc & 1) != 0) {
              local_f4 = local_a8;
              local_f8 = FUN_00044838(local_b8);
              local_90 = 0xffffffff;
              iVar1 = FUN_0014d86c(local_f4,local_f8);
              if (iVar1 != 0) {
                local_fc = local_ac;
                if (local_ac != (int *)0x0) {
                  local_90 = 0xffffffff;
                  (**(code **)(*local_ac + 4))(local_ac);
                }
                local_100 = local_a8;
                local_104 = FUN_00044838(local_b8);
                local_90 = 0xffffffff;
                FUN_0014d86c(local_100,local_104);
                local_90 = 0xffffffff;
                FUN_0013e03c();
                goto LAB_000f6002;
              }
            }
            local_90 = 0xffffffff;
            FUN_0013e03c(local_ac);
            local_90 = 0xffffffff;
            FUN_001528c0(local_a8,local_ac);
          }
        }
LAB_000f6002:
        local_b4 = local_b4 + 1;
      }
      local_9c = local_b0 & 1;
    }
  }
  local_10c = (uint)local_9c;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_10c & 1;
}



// ==== 000f5a1c  size=744  class=[GameBoard]  FUN_000f5a1c ====

uint FUN_000f5a1c(int *param_1,undefined4 param_2)

{
  int iVar1;
  undefined1 auStack_120 [12];
  uint local_114;
  int *local_110;
  undefined4 local_10c;
  undefined4 local_108;
  int *local_104;
  undefined4 local_100;
  undefined4 local_fc;
  undefined4 local_f8;
  undefined4 local_f4;
  undefined4 local_f0;
  int *local_ec;
  undefined4 local_e8;
  undefined4 local_e4;
  int local_e0;
  int local_dc;
  undefined1 **local_d8;
  undefined4 local_d4;
  int local_d0;
  int *local_cc;
  byte local_c8;
  byte local_bc;
  int local_b8;
  int local_b4;
  byte local_b0;
  int *local_ac;
  undefined4 local_a8;
  undefined4 local_a4;
  int *local_a0;
  byte local_9c;
  int *local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = auStack_120;
  local_d0 = param_1[4];
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_000f5d38 + 0xf5a56;
  local_d8 = &local_74;
  local_70 = (DAT_000f5d3c | 1) + 0xf5a6e;
  local_d4 = 0;
  local_cc = param_1;
  local_a4 = param_2;
  local_a0 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  if ((local_d0 == 0) || (iVar1 = FUN_000f6ac8(local_cc[4]), iVar1 == 0)) {
    local_9c = 0;
  }
  else {
    local_a8 = FUN_000f6ac8(local_cc[4]);
    local_ac = (int *)0x0;
    local_b0 = 0;
    local_b4 = 0;
    while( true ) {
      local_90 = 0xffffffff;
      local_dc = local_b4;
      iVar1 = (**(code **)(*local_cc + 0x4c))(local_cc);
      if (iVar1 <= local_dc) break;
      local_90 = 0xffffffff;
      local_e0 = 0;
      local_b8 = (**(code **)(*local_cc + 0x50))(local_cc,local_b4);
      if (local_b8 != local_e0) {
        local_bc = 0;
        local_e4 = local_a8;
        local_e8 = FUN_00044838(local_b8);
        local_90 = 0xffffffff;
        local_ac = (int *)FUN_0014d86c(local_e4,local_e8);
        if (local_ac == (int *)0x0) {
          local_90 = 0xffffffff;
          local_ec = (int *)__Znwm(0xd8);
          local_90 = 1;
          local_98 = local_ec;
          local_f0 = FUN_00044838(local_b8);
          local_90 = 2;
          FUN_0013e01c(local_ec,local_f0);
          local_ac = local_ec;
          local_bc = 1;
        }
        local_90 = 0xffffffff;
        local_f4 = 0xffffffff;
        local_f8 = 1;
        local_c8 = FUN_00115460(local_b8,0xffffffff,local_a4,1);
        local_c8 = local_c8 & 1;
        if (local_c8 == 0) {
          if (((local_bc & 1) != 0) && (local_110 = local_ac, local_ac != (int *)0x0)) {
            local_90 = 0xffffffff;
            (**(code **)(*local_ac + 4))(local_ac);
          }
        }
        else {
          local_b0 = 1;
          if ((local_bc & 1) != 0) {
            local_fc = local_a8;
            local_100 = FUN_00044838(local_b8);
            local_90 = 0xffffffff;
            iVar1 = FUN_0014d86c(local_fc,local_100);
            if (iVar1 != 0) {
              local_104 = local_ac;
              if (local_ac != (int *)0x0) {
                local_90 = 0xffffffff;
                (**(code **)(*local_ac + 4))(local_ac);
              }
              local_108 = local_a8;
              local_10c = FUN_00044838(local_b8);
              local_90 = 0xffffffff;
              FUN_0014d86c(local_108,local_10c);
              local_90 = 0xffffffff;
              FUN_0013e03c();
              goto LAB_000f5cc6;
            }
          }
          local_90 = 0xffffffff;
          FUN_0013e03c(local_ac);
          local_90 = 0xffffffff;
          FUN_001528c0(local_a8,local_ac);
        }
      }
LAB_000f5cc6:
      local_b4 = local_b4 + 1;
    }
    local_9c = local_b0 & 1;
  }
  local_114 = (uint)local_9c;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_114 & 1;
}



// ==== 00108d04  size=705  class=[Entity]  FUN_00108d04 ====

undefined1 FUN_00108d04(int *param_1,undefined4 param_2,undefined4 param_3)

{
  undefined4 uVar1;
  uint uVar2;
  int iVar3;
  int iVar4;
  undefined4 uVar5;
  undefined4 local_2c;
  undefined1 auStack_28 [8];
  undefined1 auStack_20 [8];
  undefined4 local_18;
  undefined4 local_14;
  int *local_10;
  
  local_18 = param_3;
  local_14 = param_2;
  local_10 = param_1;
  uVar1 = FUN_00043dcc(param_2);
  FUN_00043db8(auStack_20,param_2,uVar1);
  uVar1 = FUN_001ff628();
  FUN_00200e70(auStack_28,uVar1,auStack_20);
  uVar2 = FUN_00101380(param_1);
  if ((uVar2 & 1) == 0) {
    return 0;
  }
  iVar3 = FUN_0010172c(param_1);
  iVar4 = FUN_0011e31c(param_1[7],4);
  if (iVar4 == 0) {
    if ((iVar3 != 0) && (iVar4 = FUN_00044900(param_1), iVar4 == 1)) {
      uVar1 = FUN_0010172c(param_1);
      iVar4 = FUN_0013af24(uVar1,4);
      if (iVar4 != 0) {
        local_2c = FUN_0018df4c(4,1,DAT_00108fcc);
        goto LAB_00108ec2;
      }
    }
    if (((iVar3 == 0) || (iVar3 = FUN_0013af24(iVar3,2), iVar3 == 0)) ||
       (uVar2 = FUN_001003cc(param_1), (uVar2 & 1) == 0)) {
      uVar1 = FUN_001f4000(DAT_00108fc8,0x3fc00000);
      local_2c = FUN_001eadf0(uVar1,0x40000000);
    }
    else {
      uVar1 = FUN_0018df4c(2,1,DAT_00108fcc);
      uVar5 = FUN_001f4000(DAT_00108fc8,0x3fc00000);
      uVar5 = FUN_001eadf0(uVar5,0x40000000);
      local_2c = FUN_001f1cb0(uVar1,uVar5,0);
    }
  }
  else {
    uVar1 = FUN_001f4000(DAT_00108fc8,0x3fc00000);
    local_2c = FUN_001eadf0(uVar1,0x40000000);
  }
LAB_00108ec2:
  iVar3 = FUN_00044900(param_1);
  if (iVar3 == 1) {
    (**(code **)(*param_1 + 0x28))(param_1,1000);
    uVar1 = FUN_001016f8(param_1);
    FUN_001fe488(uVar1,local_2c);
  }
  else {
    iVar3 = FUN_00044900(param_1);
    if (((iVar3 == 2) || (iVar3 = FUN_00044900(param_1), iVar3 == 3)) ||
       ((iVar3 = FUN_00044900(param_1), iVar3 == 4 || (iVar3 = FUN_00044900(param_1), iVar3 == 5))))
    {
      uVar1 = FUN_001016f8(param_1);
      FUN_001fe488(uVar1,local_2c);
    }
    else {
      iVar3 = FUN_00044900(param_1);
      if (iVar3 == 9) {
        uVar1 = FUN_001016f8(param_1);
        FUN_001fe488(uVar1,local_2c);
      }
    }
  }
  FUN_001086dc(param_1,1);
  if ((*(int *)PTR_DAT_0074c17c != 0) &&
     (iVar3 = FUN_0011e700(*(undefined4 *)PTR_DAT_0074c17c), iVar3 != 0)) {
    uVar1 = FUN_0011e700(*(undefined4 *)PTR_DAT_0074c17c);
    FUN_0031fea8(uVar1,param_1);
  }
  return 1;
}



// ==== 0003d94c  size=561  class=[Game]  FUN_0003d94c ====

void FUN_0003d94c(int *param_1)

{
  undefined4 uVar1;
  uint uVar2;
  int iVar3;
  uint uVar4;
  int *piVar5;
  code *pcVar6;
  undefined1 auStack_2c [8];
  undefined1 auStack_24 [8];
  int local_1c;
  undefined4 *local_18;
  uint local_14;
  int *local_10;
  
  if ((*(byte *)(param_1 + 0x29a) & 1) == 0) {
    return;
  }
  *(byte *)(param_1 + 0x29a) = *(byte *)(param_1 + 0x29a) & 0xfe;
  local_10 = param_1;
  if ((*(byte *)(param_1 + 0x294) & 1) == 0) {
    (**(code **)(*param_1 + 0x38))(param_1,1);
  }
  FUN_0003b180(param_1);
  FUN_0003b0f0(param_1);
  uVar1 = FUN_0003d58c(param_1);
  uVar2 = FUN_0003d564(param_1,uVar1);
  if ((uVar2 & 1) != 0) {
    uVar1 = FUN_0003db84(param_1);
    iVar3 = FUN_002ffb94(PTR_DAT_0074c16c,uVar1);
    if (iVar3 == 1) {
      uVar1 = FUN_0003d58c(param_1);
      FUN_0003d5b0(param_1,uVar1);
      goto LAB_0003da1c;
    }
  }
  uVar1 = FUN_000440e8(param_1);
  uVar2 = FUN_0003d564(param_1,uVar1);
  if ((uVar2 & 1) != 0) {
    uVar1 = FUN_000440e8(param_1);
    FUN_0003d5b0(param_1,uVar1);
  }
LAB_0003da1c:
  FUN_0003dbc0(param_1,DAT_0003db80);
  for (local_14 = 0; uVar2 = local_14, uVar4 = FUN_00043c24(param_1 + 0x2a8), uVar2 < uVar4;
      local_14 = local_14 + 1) {
    piVar5 = (int *)FUN_00043c3c(param_1 + 0x2a8,local_14);
    local_18 = (undefined4 *)*piVar5;
    if ((local_18 != (undefined4 *)0x0) &&
       (local_1c = FUN_0003c194(param_1,*local_18), local_1c != 0)) {
      uVar2 = (**(code **)(*(int *)(local_1c + 0x18) + 0x1c))(local_1c + 0x18);
      if ((uVar2 & 1) == 0) {
        iVar3 = local_1c + 0x18;
        pcVar6 = *(code **)(*(int *)(local_1c + 0x18) + 0x10);
        (**(code **)(*(int *)param_1[0x21] + 0x3c))(auStack_2c,(int *)param_1[0x21],local_18 + 1,1);
        (*pcVar6)(iVar3,auStack_2c);
      }
      else {
        piVar5 = (int *)FUN_001016f8(local_1c);
        pcVar6 = *(code **)(*piVar5 + 0x4c);
        (**(code **)(*(int *)param_1[0x21] + 0x3c))(auStack_24,(int *)param_1[0x21],local_18 + 1,1);
        (*pcVar6)(piVar5,auStack_24);
      }
      FUN_001183cc(local_1c,0x15,local_18 + 1,DAT_0003db80,0);
    }
  }
  if (*(int *)PTR_DAT_0074c17c != 0) {
    FUN_000e0ab0(*(undefined4 *)PTR_DAT_0074c17c);
  }
  return;
}



// ==== 0003d6c4  size=553  class=[Game]  FUN_0003d6c4 ====

undefined4 FUN_0003d6c4(int param_1)

{
  uint uVar1;
  int *piVar2;
  uint uVar3;
  int iVar4;
  undefined4 uVar5;
  undefined4 uVar6;
  code *pcVar7;
  int local_34;
  undefined1 auStack_2c [8];
  undefined1 auStack_24 [8];
  int *local_1c;
  undefined4 *local_18;
  uint local_14;
  int local_10;
  
  local_10 = param_1;
  for (local_14 = 0; uVar3 = local_14, uVar1 = FUN_00043c24(param_1 + 0xaa0), uVar3 < uVar1;
      local_14 = local_14 + 1) {
    piVar2 = (int *)FUN_00043c3c(param_1 + 0xaa0,local_14);
    local_18 = (undefined4 *)*piVar2;
    if ((local_18 != (undefined4 *)0x0) &&
       (local_1c = (int *)FUN_0003c194(param_1,*local_18), local_1c != (int *)0x0)) {
      uVar3 = (**(code **)(local_1c[6] + 0x1c))(local_1c + 6);
      if ((uVar3 & 1) == 0) {
        piVar2 = local_1c + 6;
        pcVar7 = *(code **)(local_1c[6] + 0x10);
        (**(code **)(**(int **)(param_1 + 0x84) + 0x3c))
                  (auStack_2c,*(int **)(param_1 + 0x84),local_18 + 1,1);
        (*pcVar7)(piVar2,auStack_2c);
      }
      else {
        piVar2 = (int *)FUN_001016f8(local_1c);
        pcVar7 = *(code **)(*piVar2 + 0x4c);
        (**(code **)(**(int **)(param_1 + 0x84) + 0x3c))
                  (auStack_24,*(int **)(param_1 + 0x84),local_18 + 1,1);
        (*pcVar7)(piVar2,auStack_24);
      }
      iVar4 = FUN_00101234(local_1c);
      if (iVar4 != 0) {
        piVar2 = (int *)FUN_00101234(local_1c);
        (**(code **)(*piVar2 + 0x124))(piVar2,0xff);
        uVar5 = (**(code **)(**(int **)(param_1 + 0x84) + 0xac))
                          (*(int **)(param_1 + 0x84),local_18 + 1);
        (**(code **)(*local_1c + 0x28))(local_1c,uVar5);
        uVar5 = FUN_00101234(local_1c);
        uVar6 = FUN_0013cf5c(PTR_DAT_0074c184,DAT_0003d8f4,0x3f800000);
        FUN_00156fa4(uVar5,0x14,uVar6,1,DAT_0003d8f0);
      }
    }
  }
  local_34 = FUN_00043c64(param_1 + 0x48);
  while (local_34 = local_34 + -1, -1 < local_34) {
    piVar2 = (int *)FUN_00043c7c(param_1 + 0x48,local_34);
    iVar4 = *piVar2;
    if (iVar4 != 0) {
      FUN_00147940(iVar4,0);
      FUN_00147f40(iVar4);
    }
  }
  return 1;
}



// ==== 0003ceb8  size=477  class=[Game]  FUN_0003ceb8 ====

void FUN_0003ceb8(int *param_1,byte param_2)

{
  uint uVar1;
  int *piVar2;
  undefined4 *puVar3;
  code *pcVar4;
  bool bVar5;
  undefined1 auStack_20 [8];
  byte local_18;
  int *local_14;
  byte local_10;
  int *local_c;
  
  local_10 = param_2 & 1;
  local_c = param_1;
  if (local_10 != 0) {
    while( true ) {
      uVar1 = FUN_0004410c(&DAT_007eaddc);
      bVar5 = false;
      if (1 < uVar1) {
        piVar2 = (int *)FUN_00044134(&DAT_007eaddc);
        bVar5 = *piVar2 != 0;
      }
      if (!bVar5) break;
      puVar3 = (undefined4 *)FUN_00044134(&DAT_007eaddc);
      if (*(int *)*puVar3 != 0) {
        __ZdaPv(*(int *)*puVar3);
      }
      piVar2 = (int *)FUN_00044134(&DAT_007eaddc);
      if (*piVar2 != 0) {
        __ZdlPv(*piVar2);
      }
      FUN_00044168(&DAT_007eaddc);
    }
  }
  puVar3 = (undefined4 *)FUN_00044134(&DAT_007eaddc);
  local_14 = (int *)*puVar3;
  (**(code **)(*param_1 + 0x1c))(param_1,0);
  local_18 = FUN_0003d09c(param_1,*local_14,local_14[1],DAT_007d6fb8,DAT_007d6fbc,0);
  local_18 = local_18 & 1;
  if (local_18 != 0) {
    pcVar4 = *(code **)(*param_1 + 0x18);
    FUN_0020df1c(auStack_20,DAT_0003d098,DAT_0003d098);
    (*pcVar4)(param_1,auStack_20,0);
    uVar1 = FUN_0004410c(&DAT_007eaddc);
    if (1 < uVar1) {
      if (*local_14 != 0) {
        __ZdaPv(*local_14);
      }
      if (local_14 != (int *)0x0) {
        __ZdlPv(local_14);
      }
      FUN_00044168(&DAT_007eaddc);
      *(byte *)(param_1 + 0x29a) = *(byte *)(param_1 + 0x29a) & 0xfb | 4;
    }
    FUN_0003cdbc(param_1,local_10 & 1);
  }
  return;
}



// ==== 00136f10  size=447  class=[Player]  FUN_00136f10 ====

byte FUN_00136f10(int param_1,undefined4 param_2)

{
  byte bVar1;
  uint uVar2;
  undefined4 uVar3;
  int *piVar4;
  code *pcVar5;
  undefined4 uVar6;
  undefined1 auStack_3c [12];
  undefined1 auStack_30 [8];
  byte local_28;
  float local_24 [2];
  byte local_1c;
  undefined4 local_18;
  int local_14;
  byte local_10;
  
  local_18 = param_2;
  local_14 = param_1;
  uVar2 = FUN_00043cf8(param_1,param_2);
  if ((uVar2 & 1) == 0) {
    local_10 = 0;
  }
  else {
    local_1c = 1;
    uVar2 = FUN_00136e38(param_1);
    if (((uVar2 & 1) != 0) && (*(int *)PTR_DAT_0074c17c != 0)) {
      FUN_000dccf0(*(undefined4 *)PTR_DAT_0074c17c);
    }
    if ((*(int *)(param_1 + 0x1c) != 0) && (uVar2 = FUN_00136e38(param_1), (uVar2 & 1) != 0)) {
      uVar3 = FUN_001ff628();
      FUN_002005e4(local_24,uVar3);
      piVar4 = *(int **)(param_1 + 0x1c);
      pcVar5 = *(code **)(*piVar4 + 0x10);
      FUN_0020df1c(auStack_30,local_24[0] / 2.0 + 8.0,0x41a80000);
      local_28 = (*pcVar5)(piVar4,auStack_30);
      local_28 = local_28 & 1;
      if (local_28 == 0) {
        local_1c = 0;
      }
    }
    uVar2 = FUN_00043c90(PTR_DAT_0074c188);
    if ((((uVar2 & 1) != 0) && (*(int *)(param_1 + 0x38) != 0)) &&
       (uVar2 = FUN_00136e38(param_1), (uVar2 & 1) != 0)) {
      piVar4 = *(int **)(param_1 + 0x38);
      pcVar5 = *(code **)(*piVar4 + 0x10);
      uVar6 = 0x19;
      uVar3 = FUN_0020df1c(auStack_3c,0x41c80000,0x41c80000);
      bVar1 = (*pcVar5)(piVar4,auStack_3c,piVar4,pcVar5,uVar3,piVar4,pcVar5,uVar6);
      if ((bVar1 & 1) == 0) {
        local_1c = 0;
      }
    }
    local_10 = local_1c & 1;
  }
  return local_10;
}



// ==== 0010948c  size=361  class=[Entity]  FUN_0010948c ====

void FUN_0010948c(int param_1)

{
  int iVar1;
  undefined4 uVar2;
  undefined4 uVar3;
  uint uVar4;
  
  if (*(int *)(param_1 + 0x1c) != 0) {
    FUN_0011e738(*(undefined4 *)(param_1 + 0x1c));
    iVar1 = FUN_001016f8(param_1);
    if (iVar1 != 0) {
      uVar2 = FUN_001016f8(param_1);
      uVar3 = FUN_001f4000(DAT_001095f8,0x3f800000);
      FUN_001fe488(uVar2,uVar3);
    }
    FUN_001086dc(param_1,0);
    iVar1 = FUN_0010172c(param_1);
    if (iVar1 != 0) {
      uVar4 = FUN_001003cc(param_1);
      if ((uVar4 & 1) == 0) {
        uVar2 = FUN_001016f8(param_1);
        uVar3 = FUN_000ff324(param_1,0x14,0);
        FUN_00156fa4(uVar2,uVar3,DAT_001095fc,1,DAT_00109600,1,0);
      }
      else {
        uVar2 = FUN_001016f8(param_1);
        uVar3 = FUN_000ff324(param_1,0,0);
        FUN_00156fa4(uVar2,uVar3,DAT_001095fc,1,DAT_00109600);
      }
    }
  }
  return;
}



// ==== 00316160  size=347  class=[ActionLinkEntities]  FUN_00316160 ====

int FUN_00316160(int param_1,int *param_2)

{
  undefined4 local_f0 [5];
  int local_dc;
  int *local_d8;
  undefined4 local_d4;
  undefined4 local_d0;
  int *local_cc;
  int local_c8;
  undefined4 local_c4;
  int *local_c0;
  undefined1 **local_bc;
  int local_b8;
  int local_ac;
  int *local_a8;
  int *local_a4;
  int local_a0;
  int local_9c;
  int *local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = (undefined1 *)local_f0;
  local_a8 = (int *)0x0;
  local_ac = 0;
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_00316300 + 0x3161aa;
  local_bc = &local_74;
  local_70 = (DAT_00316304 | 1) + 0x3161c2;
  local_c4 = 0;
  local_c0 = param_2;
  local_b8 = param_1;
  local_a4 = param_2;
  local_a0 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  if ((local_c0 == (int *)0x0) || (*local_a4 == 0)) {
    local_90 = 0xffffffff;
    local_c8 = __Znwm(0x40);
    local_90 = 1;
    local_9c = local_c8;
    FUN_00315d68();
    local_ac = local_c8;
    local_90 = 0xffffffff;
    local_cc = (int *)__Znwm(4);
    local_90 = 2;
    local_98 = local_cc;
    FUN_0021095c(local_cc,local_ac);
    local_a8 = local_cc;
    local_a4 = local_cc;
  }
  else {
    local_ac = *local_a4;
  }
  local_90 = 0xffffffff;
  local_d0 = FUN_001f0374(local_b8,local_a4);
  local_f0[0] = *(undefined4 *)(local_b8 + 0x38);
  local_d4 = FUN_003160c8(local_ac,*(undefined4 *)(local_b8 + 0x2c),*(undefined4 *)(local_b8 + 0x34)
                          ,*(undefined4 *)(local_b8 + 0x30));
  if (local_a8 != (int *)0x0) {
    local_d8 = local_a8;
    if (local_a8 != (int *)0x0) {
      __ZdlPv(local_a8);
    }
    local_a8 = (int *)0x0;
  }
  local_dc = local_ac;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_dc;
}



// ==== 0003d40c  size=344  class=[Game]  FUN_0003d40c ====

undefined1 FUN_0003d40c(int *param_1)

{
  uint uVar1;
  int iVar2;
  undefined4 uVar3;
  undefined1 local_c;
  
  if ((*(byte *)(param_1 + 0x29a) & 1) == 0) {
    (**(code **)(*param_1 + 0x38))(param_1,1);
    if ((param_1[0x298] != 0) && (uVar1 = FUN_00044194(param_1[0x298]), (uVar1 & 1) != 0)) {
      FUN_001086dc(param_1[0x298],0);
      FUN_0010a7e8(param_1[0x298]);
      FUN_0003bc04(param_1,0);
      FUN_0003bbf0(param_1,1);
    }
    iVar2 = FUN_00043c64(param_1 + 0x12);
    if (iVar2 == 0) {
      uVar3 = FUN_0003d58c(param_1);
      uVar1 = FUN_0003d564(param_1,uVar3);
      if ((uVar1 & 1) != 0) {
        uVar3 = FUN_0003d58c(param_1);
        FUN_0003d5b0(param_1,uVar3);
      }
      local_c = 0;
    }
    else {
      if (*(int *)PTR_DAT_0074c17c != 0) {
        FUN_000e0828(*(undefined4 *)PTR_DAT_0074c17c);
      }
      (**(code **)(*param_1 + 0x40))(param_1);
      *(byte *)(param_1 + 0x29a) = *(byte *)(param_1 + 0x29a) & 0xfe | 1;
      FUN_0003c2ec(param_1);
      local_c = 1;
    }
  }
  else {
    local_c = 0;
  }
  return local_c;
}



// ==== 000f607c  size=334  class=[GameBoard]  FUN_000f607c ====

void FUN_000f607c(int *param_1,byte param_2,int param_3)

{
  undefined4 uVar1;
  int iVar2;
  uint uVar3;
  int *piVar4;
  int iVar5;
  int iVar6;
  undefined4 uVar7;
  undefined4 uVar8;
  int local_24;
  int local_18;
  
  for (local_18 = 0; iVar2 = (**(code **)(*param_1 + 0x4c))(param_1), local_18 < iVar2;
      local_18 = local_18 + 1) {
    iVar2 = (**(code **)(*param_1 + 0x50))(param_1,local_18);
    if ((iVar2 != 0) &&
       (uVar3 = (**(code **)(*(int *)(iVar2 + 0x18) + 0x1c))(iVar2 + 0x18), (uVar3 & 1) != 0)) {
      piVar4 = (int *)FUN_000f6ad4(iVar2);
      for (local_24 = 0; iVar5 = (**(code **)(*piVar4 + 0x4c))(piVar4), local_24 < iVar5;
          local_24 = local_24 + 1) {
        iVar5 = (**(code **)(*piVar4 + 0x50))(piVar4,local_24);
        if ((iVar5 != 0) && (iVar6 = FUN_000f6ae0(iVar5), iVar6 == param_3)) {
          FUN_000fff8c(iVar5);
          iVar5 = FUN_000f6aec();
          uVar1 = DAT_000f61cc;
          if ((iVar5 != 0) && (*(int *)(iVar5 + 0x14) != -1)) {
            uVar8 = 0;
            uVar7 = (**(code **)(*(int *)(iVar2 + 0x18) + 0xc))(DAT_000f61cc,iVar2 + 0x18);
            FUN_00101c74(uVar7,*(undefined4 *)(iVar5 + 0x14),param_2 & 1,1,uVar1,uVar8);
          }
        }
      }
    }
  }
  return;
}



// ==== 000f52f0  size=320  class=[GameBoard]  FUN_000f52f0 ====

void FUN_000f52f0(int *param_1,undefined4 param_2)

{
  undefined4 uVar1;
  int iVar2;
  code *pcVar3;
  undefined1 auStack_2c [8];
  undefined1 auStack_24 [8];
  int local_1c;
  int local_18;
  int local_14;
  undefined4 local_10;
  int *local_c;
  
  local_10 = param_2;
  local_c = param_1;
  FUN_000eedc4(param_1,param_2);
  if (param_1[1] != 0) {
    FUN_000f2f24(param_1[1]);
  }
  FUN_000f3554(param_1[1]);
  (**(code **)(*param_1 + 0xec))(param_1,0,local_10);
  local_14 = 0;
  for (local_18 = 0; local_18 < param_1[9]; local_18 = local_18 + 1) {
    for (local_1c = 0; local_1c < param_1[10]; local_1c = local_1c + 1) {
      iVar2 = param_1[1];
      FUN_00060374(auStack_24,local_18,local_1c);
      FUN_000f2d80(iVar2,auStack_24,1,DAT_000f5430);
      iVar2 = param_1[4];
      pcVar3 = *(code **)(*param_1 + 0x5c);
      FUN_00060374(auStack_2c,local_18,local_1c);
      uVar1 = (*pcVar3)(param_1,auStack_2c);
      local_14 = FUN_0003c194(iVar2,uVar1);
      if (local_14 != 0) {
        FUN_0011bcf8(local_14,0,0);
      }
    }
  }
  return;
}



// ==== 0003bc40  size=283  class=[Game]  FUN_0003bc40 ====

void FUN_0003bc40(int param_1,int param_2,undefined4 param_3)

{
  undefined4 uVar1;
  uint uVar2;
  float fVar3;
  undefined1 auStack_30 [8];
  float local_28;
  undefined1 auStack_24 [8];
  undefined1 auStack_1c [8];
  undefined4 local_14;
  int local_10;
  int local_c;
  
  local_14 = param_3;
  local_10 = param_2;
  local_c = param_1;
  if (param_2 != 0) {
    uVar1 = FUN_00043dcc(param_2);
    FUN_00043db8(auStack_1c,param_2,uVar1);
    uVar1 = FUN_001ff628();
    FUN_00200e70(auStack_24,uVar1,auStack_1c);
    local_28 = DAT_0003bd5c;
    uVar1 = FUN_001311c4(DAT_0003bd5c);
    uVar2 = FUN_000c1c88(uVar1,**(undefined4 **)PTR_DAT_0074c168);
    if ((uVar2 & 1) != 0) {
      uVar1 = FUN_001311c4();
      FUN_00131f7c(uVar1,**(undefined4 **)PTR_DAT_0074c168,&local_28);
      FUN_0003bd80(auStack_30,auStack_24,param_1 + 0xab0);
      fVar3 = (float)FUN_0003bd60(auStack_30);
      if (fVar3 <= local_28 * local_28) {
        return;
      }
    }
  }
  FUN_0003bc04(param_1,2);
  if (*(int *)(param_1 + 0xa60) != 0) {
    if (*(int *)(param_1 + 0xa74) == 1) {
      FUN_0003bbf0(param_1,0);
    }
    (**(code **)(**(int **)(param_1 + 0xa60) + 0x18))(*(int **)(param_1 + 0xa60),local_10,local_14);
  }
  return;
}



// ==== 000f5434  size=268  class=[GameBoard]  FUN_000f5434 ====

byte FUN_000f5434(int param_1,undefined4 param_2,undefined4 param_3)

{
  uint uVar1;
  int iVar2;
  int iVar3;
  undefined1 local_c;
  
  uVar1 = FUN_000ed99c(param_1,param_2,param_3);
  if ((uVar1 & 1) == 0) {
    local_c = 0;
  }
  else {
    iVar2 = FUN_0003c194(*(undefined4 *)(param_1 + 0x10),param_2);
    if (iVar2 == 0) {
      local_c = 0;
    }
    else {
      iVar3 = FUN_00044900(iVar2);
      if (iVar3 == 9) {
        local_c = 1;
      }
      else if (iVar3 - 2U < 4) {
        uVar1 = FUN_0010c9c4(iVar2,param_3);
        if ((uVar1 & 1) == 0) {
          local_c = 0;
        }
        else {
          local_c = 1;
        }
      }
      else if (iVar3 == 1) {
        FUN_000fff8c(iVar2);
        iVar3 = FUN_000f6a70();
        if (iVar3 == -1) {
          local_c = FUN_0010ad2c(iVar2,param_3);
          local_c = local_c & 1;
        }
        else {
          local_c = 1;
        }
      }
      else {
        local_c = 0;
      }
    }
  }
  return local_c;
}



// ==== 000f5540  size=263  class=[GameBoard]  FUN_000f5540 ====

float FUN_000f5540(int *param_1,int param_2)

{
  int iVar1;
  uint uVar2;
  uint uVar3;
  int iVar4;
  undefined4 uVar5;
  uint in_fpscr;
  undefined1 auStack_2c [8];
  int local_24;
  uint local_20;
  int local_1c;
  undefined4 local_18;
  int local_14;
  int *local_10;
  float local_c;
  
  local_18 = 0;
  local_14 = param_2;
  local_10 = param_1;
  local_1c = FUN_00040a68(param_1[4]);
  if (local_1c == 0) {
    local_c = DAT_000f5648;
  }
  else {
    for (local_20 = 0; uVar3 = local_20, uVar2 = FUN_00043de4(param_1 + 5), uVar3 < uVar2;
        local_20 = local_20 + 1) {
      local_24 = (**(code **)(*param_1 + 0x50))(param_1,local_20);
      if (((local_24 != 0) && (uVar3 = FUN_001003cc(local_24), (uVar3 & 1) != 0)) &&
         (iVar4 = FUN_0004403c(local_24), iVar1 = local_1c, iVar4 == local_14)) {
        FUN_000448cc(auStack_2c,local_24);
        FUN_000fff8c(local_24);
        uVar5 = FUN_00045298();
        FUN_002eb578(iVar1,8,auStack_2c,&local_18,uVar5);
      }
    }
    local_c = (float)VectorSignedToFloat(local_18,(byte)(in_fpscr >> 0x16) & 3);
    local_c = local_c * DAT_000f564c;
  }
  return local_c;
}



// ==== 001fd178  size=259  class=[PuzzleDialogManager]  FUN_001fd178 ====

void FUN_001fd178(int param_1,float *param_2)

{
  uint uVar1;
  float fVar2;
  float fVar3;
  float fVar4;
  float fVar5;
  undefined4 local_20;
  undefined4 local_1c;
  undefined4 local_18;
  undefined4 local_14;
  float *local_10;
  int local_c;
  
  local_10 = param_2;
  local_c = param_1;
  uVar1 = FUN_0020e14c(param_2,param_1 + 0x60);
  if ((uVar1 & 1) == 0) {
    *(float *)(param_1 + 0x60) = *local_10;
    *(float *)(param_1 + 100) = local_10[1];
    FUN_001ff628();
    fVar2 = (float)FUN_00200e60();
    if (fVar2 == 1.0) {
      *(undefined4 *)(param_1 + 0x68) = *(undefined4 *)(param_1 + 0x60);
      *(undefined4 *)(param_1 + 0x6c) = *(undefined4 *)(param_1 + 100);
    }
    else {
      fVar4 = *local_10;
      FUN_001ff628();
      fVar2 = (float)FUN_00200e60();
      fVar5 = local_10[1];
      FUN_001ff628();
      fVar3 = (float)FUN_00200e60();
      FUN_0020df60(&local_18,fVar4 * fVar2,fVar5 * fVar3);
      *(undefined4 *)(param_1 + 0x68) = local_18;
      *(undefined4 *)(param_1 + 0x6c) = local_14;
    }
    FUN_0020df1c(&local_20,*(float *)(param_1 + 0x68) * *(float *)(param_1 + 0x50),
                 *(float *)(param_1 + 0x6c) * *(float *)(param_1 + 0x54));
    *(undefined4 *)(param_1 + 0x58) = local_20;
    *(undefined4 *)(param_1 + 0x5c) = local_1c;
    *(undefined1 *)(param_1 + 0xf5) = 1;
    *(undefined1 *)(param_1 + 0xf4) = 1;
    *(undefined1 *)(param_1 + 0xf6) = 1;
  }
  return;
}



// ==== 001fd27c  size=259  class=[PuzzleDialogManager]  FUN_001fd27c ====

void FUN_001fd27c(int param_1,float *param_2)

{
  uint uVar1;
  float fVar2;
  float fVar3;
  float fVar4;
  float fVar5;
  undefined4 local_20;
  undefined4 local_1c;
  undefined4 local_18;
  undefined4 local_14;
  float *local_10;
  int local_c;
  
  local_10 = param_2;
  local_c = param_1;
  uVar1 = FUN_0020e14c(param_2,param_1 + 0x68);
  if ((uVar1 & 1) == 0) {
    *(float *)(param_1 + 0x68) = *local_10;
    *(float *)(param_1 + 0x6c) = local_10[1];
    FUN_001ff628();
    fVar2 = (float)FUN_00200e60();
    if (fVar2 == 1.0) {
      *(undefined4 *)(param_1 + 0x60) = *(undefined4 *)(param_1 + 0x68);
      *(undefined4 *)(param_1 + 100) = *(undefined4 *)(param_1 + 0x6c);
    }
    else {
      fVar4 = *local_10;
      FUN_001ff628();
      fVar2 = (float)FUN_00200e60();
      fVar5 = local_10[1];
      FUN_001ff628();
      fVar3 = (float)FUN_00200e60();
      FUN_0020df60(&local_18,fVar4 / fVar2,fVar5 / fVar3);
      *(undefined4 *)(param_1 + 0x60) = local_18;
      *(undefined4 *)(param_1 + 100) = local_14;
    }
    FUN_0020df1c(&local_20,*(float *)(param_1 + 0x68) * *(float *)(param_1 + 0x50),
                 *(float *)(param_1 + 0x6c) * *(float *)(param_1 + 0x54));
    *(undefined4 *)(param_1 + 0x58) = local_20;
    *(undefined4 *)(param_1 + 0x5c) = local_1c;
    *(undefined1 *)(param_1 + 0xf5) = 1;
    *(undefined1 *)(param_1 + 0xf4) = 1;
    *(undefined1 *)(param_1 + 0xf6) = 1;
  }
  return;
}



// ==== 00108ff8  size=255  class=[Entity]  FUN_00108ff8 ====

void FUN_00108ff8(int param_1,undefined4 param_2,undefined4 param_3)

{
  undefined4 uVar1;
  int iVar2;
  uint uVar3;
  undefined4 uVar4;
  undefined4 uVar5;
  int *piVar6;
  undefined1 auStack_24 [8];
  undefined1 auStack_1c [8];
  undefined4 local_14;
  undefined4 local_10;
  int local_c;
  
  if (*(int *)(param_1 + 0x1c) != 0) {
    local_14 = param_3;
    local_10 = param_2;
    local_c = param_1;
    uVar1 = FUN_00043dcc(param_2);
    FUN_00043db8(auStack_1c,param_2,uVar1);
    uVar1 = FUN_001ff628();
    FUN_00200e70(auStack_24,uVar1,auStack_1c);
    uVar1 = *(undefined4 *)(param_1 + 0x1c);
    iVar2 = FUN_00044900();
    if ((iVar2 == 1) && (uVar3 = FUN_0011e710(uVar1), (uVar3 & 1) == 0)) {
      iVar2 = FUN_0010172c(param_1);
      if ((iVar2 != 0) && (iVar2 = FUN_00044900(param_1), iVar2 == 1)) {
        uVar4 = FUN_0010172c(param_1);
        iVar2 = FUN_0013af24(uVar4,7);
        if (iVar2 != 0) {
          FUN_001016f8(param_1);
          iVar2 = FUN_001fe500();
          if (iVar2 == 0) {
            uVar4 = FUN_001016f8(param_1);
            uVar5 = FUN_0018df4c(7,1,DAT_001090f8);
            FUN_001fe488(uVar4,uVar5);
          }
        }
      }
      FUN_0011e724(uVar1);
    }
    uVar3 = FUN_0011e710(uVar1);
    if ((uVar3 & 1) != 0) {
      piVar6 = (int *)FUN_001016f8(param_1);
      (**(code **)(*piVar6 + 0x4c))(piVar6,auStack_24);
    }
  }
  return;
}



// ==== 000eecb0  size=249  class=[EntityGrid]  FUN_000eecb0 ====

void FUN_000eecb0(int *param_1,undefined4 param_2,int *param_3)

{
  uint uVar1;
  code *pcVar2;
  int iVar3;
  undefined1 auStack_20 [8];
  int local_18;
  int *local_14;
  undefined4 local_10;
  int *local_c;
  
  local_14 = param_3;
  local_10 = param_2;
  local_c = param_1;
  uVar1 = (**(code **)(*param_1 + 0x1c))(param_1);
  if ((uVar1 & 1) != 0) {
    uVar1 = (**(code **)(*param_1 + 0xc4))(param_1,1);
    if (((uVar1 & 1) == 0) ||
       (uVar1 = (**(code **)(*local_14 + 0xc4))(local_14,1), (uVar1 & 1) != 0)) {
      uVar1 = (**(code **)(*param_1 + 0xc4))(param_1,1);
      if (((uVar1 & 1) == 0) &&
         ((uVar1 = (**(code **)(*local_14 + 0xc4))(local_14,1), (uVar1 & 1) != 0 &&
          (iVar3 = FUN_0003c194(param_1[4],local_10), iVar3 != 0)))) {
        (**(code **)(*(int *)(iVar3 + 0x18) + 0x18))(iVar3 + 0x18);
      }
    }
    else {
      local_18 = FUN_0003c194(param_1[4],local_10);
      if (local_18 != 0) {
        iVar3 = local_18 + 0x18;
        pcVar2 = *(code **)(*(int *)(local_18 + 0x18) + 0x10);
        (**(code **)(*param_1 + 0x20))(auStack_20,param_1);
        (*pcVar2)(iVar3,auStack_20);
      }
    }
  }
  return;
}



