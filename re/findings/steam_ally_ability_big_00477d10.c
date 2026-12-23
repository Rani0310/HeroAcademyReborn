================= 00477d10 FUN_00477d10 size=2429 =================
callers:
  0052128c  (none)

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_00477d10(int *param_1,int param_2)

{
  undefined4 uVar1;
  char cVar2;
  uint uVar3;
  int iVar4;
  basic_ostream<char,std::char_traits<char>_> *this;
  int iVar5;
  CCScaleTo *pCVar6;
  CCScaleBy *pCVar7;
  CCSequence *pCVar8;
  CCRepeat *pCVar9;
  CCActionInterval *pCVar10;
  CCRotateBy *pCVar11;
  CCEaseOut *pCVar12;
  CCFadeIn *pCVar13;
  CCFiniteTimeAction *pCVar14;
  undefined1 extraout_var;
  undefined1 extraout_var_00;
  undefined1 extraout_var_01;
  undefined1 extraout_var_02;
  undefined1 extraout_var_03;
  undefined1 extraout_var_04;
  undefined1 uVar15;
  undefined1 extraout_var_05;
  undefined4 extraout_EDX;
  int *piVar16;
  int iVar17;
  uint uVar18;
  int *unaff_FS_OFFSET;
  float fVar19;
  _func_basic_ostream<char,struct_std::char_traits<char>_>_ptr_basic_ostream<char,struct_std::char_traits<char>_>_ptr
  *p_Var20;
  undefined1 auStack_ac [2];
  undefined2 local_aa;
  undefined1 local_a8;
  char local_a5;
  int local_a4;
  int local_a0;
  int *local_9c;
  undefined4 local_98;
  int local_94;
  int local_90;
  int local_8c;
  int local_88;
  int local_84;
  int local_78;
  int local_74;
  int iStack_70;
  int iStack_6c;
  int local_68;
  int local_64;
  int local_60;
  int local_5c;
  undefined4 local_58;
  undefined4 local_54;
  int local_50;
  int local_4c;
  int iStack_48;
  int iStack_44;
  int local_40;
  int local_3c;
  undefined1 local_38 [28];
  uint local_1c;
  int local_14;
  undefined1 *puStack_10;
  undefined4 local_c;
  
  local_c = 0xffffffff;
  puStack_10 = &LAB_004ff3be;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)auStack_ac;
  uVar3 = DAT_00590580 ^ (uint)&stack0xffffff48;
  *unaff_FS_OFFSET = (int)&local_14;
  local_94 = param_2;
  local_9c = param_1;
  if ((((param_1[1] != 0) && (iVar17 = param_1[4], -1 < param_2)) &&
      (param_2 < *(int *)(iVar17 + 0x44) - *(int *)(iVar17 + 0x40) >> 2)) &&
     (iVar17 = *(int *)(*(int *)(iVar17 + 0x40) + param_2 * 4), local_a0 = iVar17, iVar17 != 0)) {
    switch(*(int *)(iVar17 + 0x30)) {
    case 1:
    case 9:
      if ((*(int *)(iVar17 + 0x30) != 9) ||
         (iVar4 = FUN_0043a940(*(undefined4 *)(iVar17 + 0x28)),
         (*(byte *)(iVar4 + 0x19d) & 0x10) != 0)) {
        uVar1 = *(undefined4 *)(iVar17 + 0x28);
        iVar4 = FUN_0043a940(uVar1);
        local_90 = *(int *)(iVar4 + 0x214);
        switch(*(undefined4 *)(local_90 + 4)) {
        case 0:
          iVar4 = FUN_00479050();
          if ((iVar4 != 0) && (*(int *)(iVar4 + 0x24) != 0)) {
            local_a5 = *(int *)(param_1[4] + 0x28) == 1;
            FUN_00475030();
            uVar18 = 0;
            local_c = 0;
            uVar3 = local_84 - local_88 >> 2;
            iVar17 = local_88;
            if (uVar3 != 0) {
              do {
                if (*(int *)(iVar17 + uVar18 * 4) != 0) {
                  piVar16 = *(int **)(iVar17 + uVar18 * 4);
                  if (local_a5 == '\0') {
                    iVar17 = *piVar16;
                  }
                  else {
                    iVar17 = (param_1[10] - *piVar16) + -1;
                  }
                  local_9c = (int *)piVar16[1];
                  local_a8 = 0xff;
                  local_aa = 0xffff;
                  FUN_00476f00(iVar17,local_9c,CONCAT13((char)((uint)local_9c >> 0x18),0xffffff));
                  iVar17 = local_88;
                }
                uVar18 = uVar18 + 1;
              } while (uVar18 < uVar3);
            }
            local_c = 0xffffffff;
            FUN_004790d0();
            iVar17 = local_a0;
          }
          iVar17 = FUN_0043a940(*(undefined4 *)(iVar17 + 0x28));
          if ((*(int *)(iVar17 + 0x1f0) != -1) &&
             (local_9c = (int *)0x0, param_1[6] - param_1[5] >> 2 != 0)) {
            do {
              piVar16 = local_9c;
              iVar17 = FUN_00456c30();
              if (iVar17 != 0) {
                local_58 = *(undefined4 *)(iVar17 + 0x48);
                local_54 = *(undefined4 *)(iVar17 + 0x4c);
                cVar2 = FUN_00445610();
                if (cVar2 != '\0') {
                  local_88 = *(int *)(iVar17 + 0x48);
                  local_84 = *(int *)(iVar17 + 0x4c);
                  local_aa = 0xffff;
                  FUN_00476f00(*(undefined4 *)(iVar17 + 0x48),local_84,
                               CONCAT13(extraout_var,0xffffff));
                  FUN_0044b500(1);
                  piVar16 = local_9c;
                }
              }
              local_9c = (int *)((int)piVar16 + 1);
            } while (local_9c < (int *)(param_1[6] - param_1[5] >> 2));
          }
          break;
        case 1:
          local_a4 = 0;
          if (0 < param_1[10]) {
            do {
              iVar17 = 0;
              if (0 < param_1[0xb]) {
                do {
                  local_40 = local_a4;
                  local_3c = iVar17;
                  iVar5 = (**(code **)(*param_1 + 0x54))(&local_40);
                  iVar4 = param_1[4];
                  if (((-1 < iVar5) &&
                      (iVar5 < *(int *)(iVar4 + 0x44) - *(int *)(iVar4 + 0x40) >> 2)) &&
                     (local_9c = *(int **)(*(int *)(iVar4 + 0x40) + iVar5 * 4),
                     local_9c != (int *)0x0)) {
                    uVar1 = *(undefined4 *)(local_a0 + 0x28);
                    local_a5 = '\0';
                    iVar4 = FUN_0043a940(uVar1);
                    if (((*(int *)(iVar4 + 8) != 1) &&
                        (iVar4 = FUN_0043a940(uVar1), *(int *)(iVar4 + 8) != 2)) ||
                       (cVar2 = FUN_0044b7d0(), cVar2 != '\0')) {
                      iVar4 = FUN_0043a940(*(undefined4 *)(local_a0 + 0x28));
                      uVar15 = extraout_var_03;
                      if (*(int *)(iVar4 + 8) == 3) {
                        iStack_70 = local_a4;
                        iStack_6c = iVar17;
                        cVar2 = FUN_004458e0(&iStack_70);
                        uVar15 = extraout_var_04;
                        if (cVar2 == '\0') goto LAB_004781bd;
                      }
                      cVar2 = '\x01';
                      if ((*(byte *)(local_90 + 0xc) & 8) == 0) {
                        cVar2 = local_a5;
                      }
                      local_aa = 0xffff;
                      FUN_00476f00(local_a4,iVar17,CONCAT13(uVar15,0xffffff));
                      if (cVar2 != '\0') {
                        FUN_0044b500(1);
                      }
                    }
                  }
LAB_004781bd:
                  iVar17 = iVar17 + 1;
                } while (iVar17 < param_1[0xb]);
              }
              local_a4 = local_a4 + 1;
            } while (local_a4 < param_1[10]);
          }
          break;
        case 2:
          iVar17 = FUN_0043a940(uVar1);
          iVar4 = 0;
          if (*(int *)(iVar17 + 8) == 3) {
            if (0 < param_1[10]) {
              do {
                iVar17 = 0;
                if (0 < param_1[0xb]) {
                  do {
                    local_50 = iVar4;
                    local_4c = iVar17;
                    cVar2 = FUN_004458e0(&local_50);
                    if (cVar2 != '\0') {
                      local_aa = 0xffff;
                      FUN_00476f00(iVar4,iVar17,CONCAT13(extraout_var_01,0xffffff));
                    }
                    iVar17 = iVar17 + 1;
                  } while (iVar17 < param_1[0xb]);
                }
                iVar4 = iVar4 + 1;
              } while (iVar4 < param_1[10]);
            }
          }
          else if (0 < param_1[10]) {
            do {
              iVar17 = 0;
              if (0 < param_1[0xb]) {
                do {
                  local_60 = iVar4;
                  local_5c = iVar17;
                  cVar2 = FUN_00445610();
                  if (cVar2 != '\0') {
                    local_aa = 0xffff;
                    FUN_00476f00(iVar4,iVar17,CONCAT13(extraout_var_02,0xffffff));
                  }
                  iVar17 = iVar17 + 1;
                } while (iVar17 < param_1[0xb]);
              }
              iVar4 = iVar4 + 1;
            } while (iVar4 < param_1[10]);
          }
          break;
        case 3:
          iVar17 = 0;
          if (0 < param_1[10]) {
            do {
              iVar4 = 0;
              if (0 < param_1[0xb]) {
                do {
                  local_78 = iVar17;
                  local_74 = iVar4;
                  cVar2 = FUN_00445610();
                  if (cVar2 != '\0') {
                    local_aa = 0xffff;
                    FUN_00476f00(iVar17,iVar4,CONCAT13(extraout_var_00,0xffffff));
                  }
                  iVar4 = iVar4 + 1;
                } while (iVar4 < param_1[0xb]);
              }
              iVar17 = iVar17 + 1;
            } while (iVar17 < param_1[10]);
          }
          break;
        default:
          p_Var20 = endl_exref;
          this = (basic_ostream<char,std::char_traits<char>_> *)
                 FUN_004058f0(cout_exref,"UNIMPLEMENTED DEPLOY TYPE",endl_exref);
          std::basic_ostream<char,std::char_traits<char>_>::operator<<(this,p_Var20);
          local_90 = param_1[10] + -1;
          local_9c = (int *)0x0;
          local_98 = 0;
          local_8c = param_1[0xb] + -1;
          FUN_00476db0(&local_9c,&local_90);
        }
      }
      break;
    case 2:
    case 3:
    case 4:
    case 5:
      cVar2 = FUN_0044e5f0(uVar3);
      if (cVar2 != '\0') {
        FUN_00476fe0(extraout_EDX);
        if ((_DAT_005a3168 & 1) == 0) {
          _DAT_005a3168 = _DAT_005a3168 | 1;
          local_c = 1;
          FUN_00402aa0("shield");
          local_c = CONCAT31(local_c._1_3_,2);
          DAT_005a3164 = FUN_0043a9b0(local_38);
          FUN_00402850();
          local_c = 0xffffffff;
        }
        iVar4 = FUN_0043a940(*(undefined4 *)(iVar17 + 0x28));
        if (*(int *)(iVar4 + 300) == DAT_005a3164) {
          (**(code **)(*param_1 + 0xe8))(1,*(undefined4 *)(iVar17 + 0x24));
        }
      }
      local_94 = 0;
      if (0 < param_1[10]) {
        do {
          local_a4 = 0;
          if (0 < param_1[0xb]) {
            do {
              iVar17 = local_a0;
              local_68 = local_94;
              local_64 = local_a4;
              cVar2 = FUN_00445430();
              iVar4 = local_94;
              if (cVar2 != '\0') {
                local_aa = 0xffff;
                FUN_00476f00(local_94,local_a4,CONCAT13(extraout_var_05,0xffffff));
                local_90 = *(int *)(iVar17 + 0x48);
                local_8c = *(int *)(iVar17 + 0x4c);
                FUN_00479050();
                iVar5 = FUN_0048b180();
                param_1 = local_9c;
                if (((iVar5 != 0) && (*(int *)(iVar5 + 0xc) == 7)) &&
                   ((*(int *)(iVar17 + 0x48) != iVar4 || (*(int *)(iVar17 + 0x4c) != local_a4)))) {
                  local_84 = local_a4;
                  local_88 = iVar4;
                  FUN_004772d0(0);
                  param_1 = local_9c;
                }
              }
              iStack_44 = local_a4;
              iStack_48 = iVar4;
              iVar4 = (**(code **)(*param_1 + 0x54))(&iStack_48);
              iVar17 = param_1[4];
              if (((-1 < iVar4) && (iVar4 < *(int *)(iVar17 + 0x44) - *(int *)(iVar17 + 0x40) >> 2))
                 && (iVar17 = *(int *)(*(int *)(iVar17 + 0x40) + iVar4 * 4), iVar17 != 0)) {
                local_a5 = '\0';
                cVar2 = FUN_00444aa0(&local_a5);
                if (cVar2 == '\0') {
                  if (local_a5 == '\0') {
                    cVar2 = FUN_004450d0(*(undefined4 *)(iVar17 + 0x24),1,1);
                    if (cVar2 == '\0') {
                      cVar2 = FUN_00445570();
                      FUN_0044b500(cVar2 != '\0');
                    }
                    else {
                      cVar2 = (**(code **)(*(int *)(iVar17 + 0x18) + 0x18))();
                      if (cVar2 != '\0') {
                        iVar17 = *(int *)(iVar17 + 0x1c);
                        if (*(CCSprite **)(iVar17 + 0x30) != (CCSprite *)0x0) {
                          cocos2d::CCSprite::setDisplayFrame
                                    (*(CCSprite **)(iVar17 + 0x30),
                                     *(CCSpriteFrame **)(DAT_0059edbc + 0x20c));
                          cocos2d::CCNode::stopAllActions(*(CCNode **)(iVar17 + 0x30));
                          (**(code **)(**(int **)(iVar17 + 0x30) + 0x78))(1);
                          (**(code **)(**(int **)(iVar17 + 0x30) + 0x118))(_DAT_0052c218);
                          pCVar11 = cocos2d::CCRotateBy::actionWithDuration
                                              (_DAT_0052c218,_DAT_0052c224);
                          pCVar9 = cocos2d::CCRepeat::actionWithAction
                                             ((CCFiniteTimeAction *)pCVar11,1000);
                          fVar19 = _DAT_0052c12c;
                          pCVar10 = (CCActionInterval *)
                                    cocos2d::CCScaleTo::actionWithDuration(_DAT_00519ebc,1.0);
                          goto LAB_004785f3;
                        }
                      }
                    }
                  }
                  else {
                    cVar2 = (**(code **)(*(int *)(iVar17 + 0x18) + 0x18))();
                    if (cVar2 != '\0') {
                      iVar17 = *(int *)(iVar17 + 0x1c);
                      if (*(CCSprite **)(iVar17 + 0x30) != (CCSprite *)0x0) {
                        cocos2d::CCSprite::setDisplayFrame
                                  (*(CCSprite **)(iVar17 + 0x30),
                                   *(CCSpriteFrame **)(DAT_0059edbc + 0x208));
                        cocos2d::CCNode::stopAllActions(*(CCNode **)(iVar17 + 0x30));
                        (**(code **)(**(int **)(iVar17 + 0x30) + 0x78))(1);
                        (**(code **)(**(int **)(iVar17 + 0x30) + 0x118))(0x3f800000);
                        (**(code **)(**(int **)(iVar17 + 0x30) + 0x20))(0);
                        pCVar6 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0051f190,1.0);
                        pCVar7 = cocos2d::CCScaleBy::actionWithDuration(_DAT_0051f190,_DAT_0052c228)
                        ;
                        pCVar8 = cocos2d::CCSequence::actionOneTwo
                                           ((CCFiniteTimeAction *)pCVar7,
                                            (CCFiniteTimeAction *)pCVar6);
                        pCVar9 = cocos2d::CCRepeat::actionWithAction
                                           ((CCFiniteTimeAction *)pCVar8,1000);
                        fVar19 = _DAT_0052c12c;
                        pCVar10 = (CCActionInterval *)
                                  cocos2d::CCScaleTo::actionWithDuration(_DAT_00519ebc,1.0);
LAB_004785f3:
                        pCVar12 = cocos2d::CCEaseOut::actionWithAction(pCVar10,fVar19);
                        pCVar13 = cocos2d::CCFadeIn::actionWithDuration(_DAT_00519ebc);
                        pCVar14 = cocos2d::CCSpawn::actions
                                            ((CCFiniteTimeAction *)pCVar13,pCVar12,pCVar9);
                        cocos2d::CCNode::runAction(*(CCNode **)(iVar17 + 0x30),(CCAction *)pCVar14);
                      }
                    }
                  }
                }
                else {
                  FUN_0044b530(iVar17);
                  cVar2 = (**(code **)(*(int *)(iVar17 + 0x18) + 0x18))();
                  if (cVar2 != '\0') {
                    FUN_0043f210(1);
                  }
                }
              }
              local_a4 = local_a4 + 1;
            } while (local_a4 < param_1[0xb]);
          }
          local_94 = local_94 + 1;
        } while (local_94 < param_1[10]);
      }
    }
  }
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)auStack_ac);
  return;
}



