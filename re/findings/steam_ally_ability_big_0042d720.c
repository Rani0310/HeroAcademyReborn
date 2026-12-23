================= 0042d720 FUN_0042d720 size=15414 =================
callers:
  0042a982 UNCONDITIONAL_CALL  0042a920 FUN_0042a920 size=268
  0042aa1c UNCONDITIONAL_CALL  0042a920 FUN_0042a920 size=268
  004577d8 UNCONDITIONAL_CALL  00457720 FUN_00457720 size=198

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



