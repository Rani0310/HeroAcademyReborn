// string "damageflyout.fnt" at 00521690
//    referenced from 0047b380  in FUN_0047a1d0
// string "healingflyout.fnt" at 005216ac
//    referenced from 0047b416  in FUN_0047a1d0
// string "scoreflyout.fnt" at 005216e0
//    referenced from 0047b544  in FUN_0047a1d0

// ==== 0047a1d0  FUN_0047a1d0 ====

/* WARNING: Type propagation algorithm not settling */
/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall FUN_0047a1d0(CCLayer *param_1)

{
  CCNode CVar1;
  bool bVar2;
  char cVar3;
  basic_ostream<char,std::char_traits<char>_> *this;
  CCDirector *this_00;
  int iVar4;
  code *pcVar5;
  void *pvVar6;
  CCSprite *pCVar7;
  undefined4 *puVar8;
  undefined4 *puVar9;
  char *******pppppppcVar10;
  CCTexture2D *pCVar11;
  CCLabelBMFont *pCVar12;
  CCTexture2D *pCVar13;
  int iVar14;
  uint uVar15;
  CCTextureCache *pCVar16;
  CCTexture2D *pCVar17;
  CCRect *pCVar18;
  CCSpriteFrame *pCVar19;
  CCSpriteFrameCache *pCVar20;
  CCTexture2D *pCVar21;
  CCTexture2D *pCVar22;
  undefined4 uVar23;
  CCSize *pCVar24;
  CCLabelTTF *pCVar25;
  float *pfVar26;
  CCTexture2D *pCVar27;
  undefined4 *******pppppppuVar28;
  CCNode *this_01;
  char *pcVar29;
  code *pcVar30;
  CCLayer *pCVar31;
  int *unaff_FS_OFFSET;
  CCTextAlignment CVar32;
  DropShadowInfo *pDVar33;
  OutlineFillInfo *pOVar34;
  undefined1 *puVar35;
  char *pcStack_250;
  undefined4 uStack_24c;
  undefined1 *puVar36;
  undefined1 *puVar37;
  CCTexture2D *pCStack_1ec;
  int *piVar38;
  undefined4 *puStack_1d8;
  int iStack_1c8;
  undefined4 *puStack_1c4;
  char *pcStack_1b8;
  float fVar39;
  char **ppcStack_1a4;
  char *pcStack_1a0;
  float fVar40;
  char *pcStack_170;
  CCSprite *pCStack_160;
  code *pcStack_14c;
  CCNode *pCStack_148;
  _func_basic_ostream<char,struct_std::char_traits<char>_>_ptr_basic_ostream<char,struct_std::char_traits<char>_>_ptr
  *p_Var41;
  uint *puVar42;
  char *******pppppppcStack_13c;
  void *local_12c;
  undefined4 *******pppppppuStack_128;
  float local_124;
  void *pvStack_11c;
  void *local_118;
  float fStack_114;
  char *******pppppppcStack_110;
  undefined1 auStack_10c [4];
  float local_108;
  uint local_104;
  undefined4 uStack_100;
  char *******pppppppcStack_fc;
  undefined4 uStack_f8;
  int *piStack_f0;
  CCLayer *local_ec;
  uint uStack_e8;
  undefined1 local_e4 [4];
  void *pvStack_e0;
  uint uStack_dc;
  void *local_d4;
  undefined4 local_d0;
  uint uStack_cc;
  undefined1 local_c8 [4];
  undefined4 uStack_c4;
  uint uStack_c0;
  void *local_b8;
  undefined4 local_b4;
  undefined1 local_ac [8];
  uint uStack_a4;
  undefined4 local_9c;
  undefined4 local_98;
  void *pvStack_8c;
  undefined4 uStack_80;
  undefined4 uStack_7c;
  uint uStack_78;
  undefined4 uStack_74;
  void *pvStack_70;
  undefined4 uStack_68;
  uint uStack_5c;
  void *pvStack_54;
  undefined4 uStack_4c;
  undefined4 uStack_44;
  uint uStack_40;
  void *pvStack_38;
  undefined4 uStack_28;
  uint uStack_24;
  uint local_1c;
  int local_14;
  undefined1 *local_10;
  undefined1 uStack_c;
  undefined3 uStack_b;
  
  uStack_c = 0xff;
  uStack_b = 0xffffff;
  local_10 = &LAB_00504d0f;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)&local_12c;
  pppppppcStack_13c = (char *******)(DAT_00590580 ^ (uint)&stack0xfffffec8);
  *unaff_FS_OFFSET = (int)&local_14;
  local_ec = param_1;
  bVar2 = cocos2d::CCLayer::init(param_1);
  if (bVar2) {
    if (DAT_0059edbc != (int *)0x0) {
      pCStack_148 = (CCNode *)0x5212c4;
      pcStack_14c = cout_exref;
      p_Var41 = endl_exref;
      this = (basic_ostream<char,std::char_traits<char>_> *)FUN_004058f0();
      std::basic_ostream<char,std::char_traits<char>_>::operator<<(this,p_Var41);
    }
    puVar42 = &local_104;
    DAT_0059edbc = (int *)param_1;
    this_00 = cocos2d::CCDirector::sharedDirector();
    cocos2d::CCDirector::getWinSize(this_00);
    pCStack_148 = (CCNode *)0x47a275;
    local_12c = operator_new(0x21c);
    local_10 = (undefined1 *)0x0;
    if (local_12c == (void *)0x0) {
      iVar4 = 0;
    }
    else {
      pCStack_148 = (CCNode *)0xe;
      pcStack_14c = (code *)0x5212e4;
      local_124 = local_108 - (float)_DAT_0052c6b8;
      cocos2d::CCPoint::CCPoint((CCPoint *)&local_118,local_124,_DAT_0052c5c0);
      iVar4 = FUN_00428ad0();
    }
    fVar40 = _DAT_0051f190;
    local_10 = (undefined1 *)0xffffffff;
    *(int *)(param_1 + 0x140) = iVar4;
    *(float *)(iVar4 + 0x13c) = fVar40;
    iVar4 = *(int *)(param_1 + 0x140);
    *(code **)(iVar4 + 0x140) = FUN_0047daf0;
    *(CCLayer **)(iVar4 + 0x144) = param_1;
    pCStack_148 = (CCNode *)0x51af9c;
    pcStack_14c = (code *)0x47a32b;
    FUN_004029a0();
    pCStack_148 = (CCNode *)0x47a335;
    pCStack_148 = (CCNode *)FUN_004d27f0();
    local_9c = 0;
    local_98 = 0xf;
    local_ac[0] = 0;
    pcVar29 = (char *)pCStack_148;
    do {
      cVar3 = *pcVar29;
      pcVar29 = pcVar29 + 1;
    } while (cVar3 != '\0');
    pcStack_14c = (code *)0x47a377;
    FUN_004029a0();
    local_10 = (undefined1 *)0x1;
    pCStack_148 = (CCNode *)0x47a38c;
    pCStack_148 = (CCNode *)FUN_004d27f0();
    local_b4 = 0xf;
    local_b8 = (void *)0x0;
    local_c8[0] = 0;
    pcVar29 = (char *)pCStack_148;
    do {
      cVar3 = *pcVar29;
      pcVar29 = pcVar29 + 1;
    } while (cVar3 != '\0');
    pcStack_14c = (code *)0x47a3c8;
    FUN_004029a0();
    local_10._0_1_ = 2;
    pCStack_148 = (CCNode *)0x52139c;
    local_d0 = 0xf;
    local_d4 = (void *)0x0;
    local_e4[0] = (code)0x0;
    pcStack_14c = (code *)0x47a3f5;
    FUN_004029a0();
    puVar37 = local_ac;
    local_10 = (undefined1 *)CONCAT31(local_10._1_3_,3);
    pCStack_148 = (CCNode *)local_c8;
    pcStack_14c = (code *)local_e4;
    (**(code **)(**(int **)(param_1 + 0x140) + 0x118))();
    if (0xf < uStack_dc) {
      operator_delete(piStack_f0);
    }
    uStack_dc = 0xf;
    pvStack_e0 = (void *)0x0;
    piStack_f0 = (int *)((uint)piStack_f0 & 0xffffff00);
    if (0xf < uStack_c0) {
      operator_delete(local_d4);
    }
    local_1c = 0xffffffff;
    uStack_c0 = 0xf;
    uStack_c4 = 0;
    local_d4 = (void *)((uint)local_d4 & 0xffffff00);
    if (0xf < uStack_a4) {
      operator_delete(local_b8);
    }
    (**(code **)(*(int *)param_1 + 0xec))();
    iVar4 = *(int *)(param_1 + 0x140);
    if (*(char *)(iVar4 + 0x137) != '\x01') {
      *(undefined1 *)(iVar4 + 0x137) = 1;
      *(undefined1 *)(iVar4 + 0x134) = 0;
      FUN_004291f0();
    }
    (**(code **)(**(int **)(param_1 + 0x140) + 0x78))();
    pCStack_160 = cocos2d::CCSprite::spriteWithFile("UI_SubmitButtonOverlay.png");
    *(CCSprite **)(param_1 + 0x21c) = pCStack_160;
    (**(code **)(*(int *)param_1 + 0xec))();
    pcVar30 = retain_exref;
    cocos2d::CCObject::retain(*(CCObject **)(param_1 + 0x21c));
    iVar4 = **(int **)(param_1 + 0x21c);
    (**(code **)(**(int **)(param_1 + 0x140) + 0x44))();
    (**(code **)(iVar4 + 0x48))();
    (**(code **)(**(int **)(param_1 + 0x21c) + 0x78))();
    pcStack_170 = (char *)0x47a550;
    pcVar5 = operator_new(0x21c);
    pvStack_38 = (void *)0x4;
    if (pcVar5 == (code *)0x0) {
      iVar4 = 0;
    }
    else {
      pcStack_14c = (code *)((float)local_12c - (float)_DAT_0052c3b0);
      pcStack_170 = (char *)0xe;
      cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffec0,_DAT_0052c35c,(float)pcStack_14c);
      iVar4 = FUN_00428ad0();
    }
    fVar40 = _DAT_0051f190;
    pvStack_38 = (void *)0xffffffff;
    *(int *)(param_1 + 0x158) = iVar4;
    *(float *)(iVar4 + 0x13c) = fVar40;
    iVar4 = *(int *)(param_1 + 0x158);
    *(code **)(iVar4 + 0x140) = FUN_004844a0;
    *(CCLayer **)(iVar4 + 0x144) = param_1;
    pcStack_170 = "sound/Generic_Push_Button.mp3";
    FUN_004029a0();
    pcStack_170 = (char *)0x47a614;
    pcStack_170 = (char *)FUN_004d27f0();
    uStack_c0 = 0xf;
    uStack_c4 = 0;
    local_d4 = (void *)((uint)local_d4 & 0xffffff00);
    pcVar29 = pcStack_170;
    do {
      cVar3 = *pcVar29;
      pcVar29 = pcVar29 + 1;
    } while (cVar3 != '\0');
    FUN_004029a0();
    pvStack_38 = (void *)0x5;
    pcStack_170 = (char *)0x47a66c;
    pcStack_170 = (char *)FUN_004d27f0();
    uStack_f8 = 0xf;
    pppppppcStack_fc = (char *******)0x0;
    auStack_10c[0] = 0;
    pcVar29 = pcStack_170;
    do {
      cVar3 = *pcVar29;
      pcVar29 = pcVar29 + 1;
    } while (cVar3 != '\0');
    FUN_004029a0();
    pvStack_38._0_1_ = 6;
    pcStack_170 = "UI/Avatars/Avatar_Settings.png";
    uStack_dc = 0xf;
    pvStack_e0 = (void *)0x0;
    piStack_f0 = (int *)((uint)piStack_f0 & 0xffffff00);
    FUN_004029a0();
    pvStack_38 = (void *)CONCAT31(pvStack_38._1_3_,7);
    pcStack_170 = auStack_10c;
    (**(code **)(**(int **)(param_1 + 0x158) + 0x118))();
    if (0xf < uStack_e8) {
      operator_delete(pppppppcStack_fc);
    }
    uStack_e8 = 0xf;
    local_ec = (CCLayer *)0x0;
    pppppppcStack_fc = (char *******)((uint)pppppppcStack_fc & 0xffffff00);
    if (0xf < local_104) {
      operator_delete(local_118);
    }
    uStack_44 = 0xffffffff;
    local_104 = 0xf;
    local_108 = 0.0;
    local_118 = (void *)((uint)local_118 & 0xffffff00);
    if (0xf < uStack_cc) {
      operator_delete(pvStack_e0);
    }
    (**(code **)(*(int *)param_1 + 0xec))();
    pvVar6 = operator_new(0x21c);
    uStack_4c = 8;
    if (pvVar6 == (void *)0x0) {
      iVar4 = 0;
    }
    else {
      pppppppcStack_13c = (char *******)0x3f800000;
      FUN_004d27f0();
      pCStack_160 = (CCSprite *)((float)puVar37 - (float)_DAT_0052c6b8);
      cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffeac,(float)pCStack_160,_DAT_0052c6b4);
      ppcStack_1a4 = (char **)0x47a843;
      pcStack_1a0 = pvVar6;
      iVar4 = FUN_00428ad0();
    }
    uStack_4c = 0xffffffff;
    *(int *)(param_1 + 0x144) = iVar4;
    *(code **)(iVar4 + 0x140) = FUN_0047f450;
    *(CCLayer **)(iVar4 + 0x144) = param_1;
    FUN_004029a0();
    if (*(int *)(*(int *)(param_1 + 0x144) + 0x120) != 0) {
      (*(code *)**(undefined4 **)(*(int *)(*(int *)(param_1 + 0x144) + 0x120) + 0x108))();
    }
    (**(code **)(*(int *)param_1 + 0xec))();
    (**(code **)(**(int **)(param_1 + 0x144) + 0x78))();
    iVar4 = *(int *)(param_1 + 0x144);
    if (*(char *)(iVar4 + 0x137) != '\x01') {
      *(undefined1 *)(iVar4 + 0x137) = 1;
      *(undefined1 *)(iVar4 + 0x134) = 0;
      FUN_004291f0();
    }
    pCVar7 = cocos2d::CCSprite::spriteWithFile("RematchButton01Overlay.png");
    fVar40 = 1.4041e-42;
    *(CCSprite **)(param_1 + 0x220) = pCVar7;
    (**(code **)(*(int *)param_1 + 0xec))();
    cocos2d::CCObject::retain(*(CCObject **)(param_1 + 0x220));
    iVar4 = **(int **)(param_1 + 0x220);
    (**(code **)(**(int **)(param_1 + 0x144) + 0x44))();
    (**(code **)(iVar4 + 0x48))();
    (**(code **)(**(int **)(param_1 + 0x220) + 0x78))();
    pcStack_1a0 = (char *)0x47a977;
    pvVar6 = operator_new(0x21c);
    uStack_68 = 9;
    if (pvVar6 == (void *)0x0) {
      iVar4 = 0;
    }
    else {
      pcStack_14c = _DAT_0052c3a0;
      ppcStack_1a4 = (char **)DAT_0059ee9c;
      if (DAT_0059eeb0 < 0x10) {
        ppcStack_1a4 = &DAT_0059ee9c;
      }
      pcStack_1a0 = (char *)0x20;
      pcVar5 = _DAT_0052c3a0;
      FUN_004d27f0();
      cocos2d::CCPoint::CCPoint
                ((CCPoint *)&pcStack_170,(float)pCStack_160 - (float)_DAT_0052c6b8,_DAT_0052c5c0);
      pcStack_1b8 = "UI/NextGameButton.png";
      iVar4 = FUN_00428ad0();
    }
    uStack_68 = 0xffffffff;
    *(int *)(param_1 + 0x148) = iVar4;
    *(code **)(iVar4 + 0x140) = FUN_0047f490;
    *(CCLayer **)(iVar4 + 0x144) = param_1;
    pcStack_1a0 = "sound/Generic_Push_Button.mp3";
    ppcStack_1a4 = (char **)0x47aa57;
    FUN_004029a0();
    if (*(int *)(*(int *)(param_1 + 0x148) + 0x120) != 0) {
      pcStack_1a0 = (char *)0x47aa98;
      (*(code *)**(undefined4 **)(*(int *)(*(int *)(param_1 + 0x148) + 0x120) + 0x108))();
    }
    pcStack_1a0 = *(char **)(param_1 + 0x148);
    ppcStack_1a4 = (char **)0x47aab0;
    (**(code **)(*(int *)param_1 + 0xec))();
    ppcStack_1a4 = (char **)0x0;
    (**(code **)(**(int **)(param_1 + 0x148) + 0x78))();
    iVar4 = *(int *)(param_1 + 0x148);
    if (*(char *)(iVar4 + 0x137) != '\x01') {
      *(undefined1 *)(iVar4 + 0x137) = 1;
      *(undefined1 *)(iVar4 + 0x134) = 0;
      FUN_004291f0();
    }
    *(undefined4 *)(param_1 + 0x2a8) = 0xffffffff;
    *(undefined4 *)(param_1 + 0x2ac) = 0xffffffff;
    param_1[0x2b0] = (CCLayer)0x0;
    cVar3 = '\0';
    FUN_004b4910();
    pvVar6 = operator_new(0x21c);
    uStack_74 = 10;
    if (pvVar6 == (void *)0x0) {
      iVar4 = 0;
    }
    else {
      cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe84,_DAT_0052c6b0,_DAT_0052c244);
      iVar4 = FUN_00428940();
    }
    uStack_74 = 0xffffffff;
    *(int *)(param_1 + 0x14c) = iVar4;
    *(undefined1 **)(iVar4 + 0x140) = &LAB_0047ec10;
    *(CCLayer **)(iVar4 + 0x144) = param_1;
    iVar4 = *(int *)(param_1 + 0x14c);
    *(undefined1 **)(iVar4 + 0x148) = &LAB_0047ec20;
    *(CCLayer **)(iVar4 + 0x14c) = param_1;
    FUN_004029a0();
    if (cVar3 == '\0') {
      pcVar29 = (char *)FUN_004d27f0();
      pppppppcStack_fc = (char *******)0xf;
      uStack_100 = 0;
      pppppppcStack_110 = (char *******)((uint)pppppppcStack_110 & 0xffffff00);
      do {
        cVar3 = *pcVar29;
        pcVar29 = pcVar29 + 1;
      } while (cVar3 != '\0');
      FUN_004029a0();
      uStack_74 = 0xe;
      pcVar29 = (char *)FUN_004d27f0();
      pCStack_148 = (CCNode *)((uint)pCStack_148 & 0xffffff00);
      do {
        cVar3 = *pcVar29;
        pcVar29 = pcVar29 + 1;
      } while (cVar3 != '\0');
      FUN_004029a0();
      uStack_74._0_1_ = 0xf;
      local_118 = (void *)0xf;
      pvStack_11c = (void *)0x0;
      local_12c = (void *)((uint)local_12c & 0xffffff00);
      FUN_004029a0();
      uStack_74 = CONCAT31(uStack_74._1_3_,0x10);
      (**(code **)(**(int **)(param_1 + 0x14c) + 0x118))();
      if (0xf < (uint)local_124) {
        pcStack_1b8 = (char *)0x47ae3f;
        operator_delete((void *)0x0);
      }
      local_124 = 2.10195e-44;
      pppppppuStack_128 = (undefined4 *******)0x0;
      if ((uint *)0xf < puVar42) {
        pcStack_1b8 = (char *)0x47ae70;
        operator_delete(pcVar5);
      }
    }
    else {
      pcVar29 = (char *)FUN_004d27f0();
      pppppppcStack_fc = (char *******)0xf;
      uStack_100 = 0;
      pppppppcStack_110 = (char *******)((uint)pppppppcStack_110 & 0xffffff00);
      do {
        cVar3 = *pcVar29;
        pcVar29 = pcVar29 + 1;
      } while (cVar3 != '\0');
      FUN_004029a0();
      uStack_74 = 0xb;
      pcVar29 = (char *)FUN_004d27f0();
      pCStack_148 = (CCNode *)((uint)pCStack_148 & 0xffffff00);
      do {
        cVar3 = *pcVar29;
        pcVar29 = pcVar29 + 1;
      } while (cVar3 != '\0');
      FUN_004029a0();
      uStack_74._0_1_ = 0xc;
      local_118 = (void *)0xf;
      pvStack_11c = (void *)0x0;
      local_12c = (void *)((uint)local_12c & 0xffffff00);
      FUN_004029a0();
      uStack_74 = CONCAT31(uStack_74._1_3_,0xd);
      (**(code **)(**(int **)(param_1 + 0x14c) + 0x118))();
      if (0xf < (uint)local_124) {
        pcStack_1b8 = (char *)0x47acc1;
        operator_delete((void *)0x0);
      }
      local_124 = 2.10195e-44;
      pppppppuStack_128 = (undefined4 *******)0x0;
      if ((uint *)0xf < puVar42) {
        pcStack_1b8 = (char *)0x47acf5;
        operator_delete(pcVar5);
      }
    }
    uStack_80 = 0xffffffff;
    if (0xf < (uint)local_108) {
      uStack_80 = 0xffffffff;
      pcStack_1b8 = (char *)0x47aea7;
      operator_delete(pvStack_11c);
    }
    pcStack_1b8 = *(char **)(param_1 + 0x14c);
    fVar39 = 1.4013e-45;
    (**(code **)(*(int *)param_1 + 0xec))();
    pCVar7 = cocos2d::CCSprite::spriteWithFile("ActionPoints_Arrow.png");
    *(CCSprite **)(param_1 + 0x218) = pCVar7;
    cocos2d::CCObject::retain((CCObject *)pCVar7);
    iVar4 = **(int **)(param_1 + 0x218);
    puStack_1c4 = (undefined4 *)0x47aeff;
    cocos2d::CCPoint::CCPoint((CCPoint *)&ppcStack_1a4,_DAT_0052c6ac,_DAT_0052c22c);
    (**(code **)(iVar4 + 0x48))();
    puStack_1c4 = (undefined4 *)0x47af25;
    (**(code **)(*(int *)(*(int *)(param_1 + 0x218) + 0x108) + 0xc))();
    iStack_1c8 = *(int *)(param_1 + 0x218);
    puStack_1c4 = (undefined4 *)0x2;
    (**(code **)(**(int **)(param_1 + 0x14c) + 0xec))();
    uStack_e8 = 0xf;
    local_ec = (CCLayer *)0x0;
    pppppppcStack_fc = (char *******)((uint)pppppppcStack_fc & 0xffffff00);
    FUN_004029a0();
    local_98 = 0x11;
    local_104 = 0xf;
    local_108 = 0.0;
    local_118 = (void *)((uint)local_118 & 0xffffff00);
    FUN_004029a0();
    local_98 = CONCAT31(local_98._1_3_,0x12);
    FUN_004029a0();
    pppppppcVar10 = pppppppcStack_fc;
    if (uStack_e8 < 0x10) {
      pppppppcVar10 = (char *******)&pppppppcStack_fc;
    }
    pCVar7 = cocos2d::CCSprite::spriteWithFile((char *)pppppppcVar10);
    *(CCSprite **)(param_1 + 0x24c) = pCVar7;
    cocos2d::CCObject::retain((CCObject *)pCVar7);
    iVar4 = **(int **)(param_1 + 0x24c);
    cocos2d::CCPoint::CCPoint
              ((CCPoint *)&stack0xfffffe4c,(float)pvVar6 * (float)_DAT_0052c130,
               fVar40 - (float)_DAT_0052c120);
    (**(code **)(iVar4 + 0x48))();
    puVar8 = (undefined4 *)(**(int **)(param_1 + 0x24c) + 0x80);
    puStack_1d8 = (undefined4 *)0x47b079;
    cocos2d::CCPoint::CCPoint((CCPoint *)&pcStack_1b8,1.0,_DAT_0051f190);
    (*(code *)*puVar8)();
    puStack_1d8 = (undefined4 *)0x47b097;
    (**(code **)(**(int **)(param_1 + 0x24c) + 0x3c))();
    puStack_1d8 = (undefined4 *)0x5;
    (**(code **)(*(int *)param_1 + 0xec))();
    pppppppcVar10 = pppppppcStack_110;
    if (pppppppcStack_fc < (char *******)0x10) {
      pppppppcVar10 = (char *******)&pppppppcStack_110;
    }
    pCVar7 = cocos2d::CCSprite::spriteWithFile((char *)pppppppcVar10);
    *(CCSprite **)(param_1 + 0x250) = pCVar7;
    cocos2d::CCObject::retain((CCObject *)pCVar7);
    puVar9 = (undefined4 *)(**(int **)(param_1 + 0x250) + 0x48);
    cocos2d::CCPoint::CCPoint
              ((CCPoint *)&iStack_1c8,(float)ppcStack_1a4 * (float)_DAT_0052c130,
               (float)pcStack_1a0 - (float)_DAT_0052c120);
    (*(code *)*puVar9)();
    puStack_1c4 = (undefined4 *)(**(int **)(param_1 + 0x250) + 0x80);
    pCStack_1ec = (CCTexture2D *)0x47b151;
    cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe34,0.0,_DAT_0051f190);
    (*(code *)*puStack_1c4)();
    pCStack_1ec = *(CCTexture2D **)(param_1 + 0x250);
    (**(code **)(*(int *)param_1 + 0xec))();
    cVar3 = FUN_004370e0();
    if (cVar3 != '\0') {
      pppppppcVar10 = pppppppcStack_13c;
      if (pppppppuStack_128 < (undefined4 *******)0x10) {
        pppppppcVar10 = (char *******)&pppppppcStack_13c;
      }
      pCVar7 = cocos2d::CCSprite::spriteWithFile((char *)pppppppcVar10);
      *(CCSprite **)(param_1 + 0x240) = pCVar7;
      cocos2d::CCObject::retain((CCObject *)pCVar7);
      (**(code **)(**(int **)(param_1 + 0x240) + 0x3c))();
      (*(code *)**(undefined4 **)(*(int *)(param_1 + 0x240) + 0x108))();
      puStack_1d8 = (undefined4 *)(**(int **)(param_1 + 0x240) + 0x80);
      cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe20,0.0,0.0);
      (*(code *)*puStack_1d8)();
      (**(code **)(**(int **)(param_1 + 0x24c) + 0xf0))();
      pCVar7 = cocos2d::CCSprite::spriteWithFile((char *)&pcStack_14c);
      *(CCSprite **)(param_1 + 0x244) = pCVar7;
      cocos2d::CCObject::retain((CCObject *)pCVar7);
      pCStack_1ec = (CCTexture2D *)CONCAT13(pCStack_1ec._3_1_,0x3232ea);
      (*(code *)**(undefined4 **)(*(int *)(param_1 + 0x244) + 0x108))();
      puVar9 = (undefined4 *)(**(int **)(param_1 + 0x244) + 0x80);
      cocos2d::CCPoint::CCPoint((CCPoint *)&pCStack_1ec,0.0,0.0);
      (*(code *)*puVar9)();
      (**(code **)(**(int **)(param_1 + 0x250) + 0xf0))();
    }
    pCVar7 = cocos2d::CCSprite::spriteWithFile("VsBadge.png");
    *(CCSprite **)(param_1 + 0x248) = pCVar7;
    cocos2d::CCObject::retain((CCObject *)pCVar7);
    iVar4 = **(int **)(param_1 + 0x248);
    pCVar11 = (CCTexture2D *)
              cocos2d::CCPoint::CCPoint
                        ((CCPoint *)&puStack_1d8,fVar39 * (float)_DAT_0052c130,
                         (float)puVar8 - (float)_DAT_0052c278);
    (**(code **)(iVar4 + 0x48))();
    pCVar27 = *(CCTexture2D **)(param_1 + 0x248);
    (**(code **)(*(int *)param_1 + 0xec))();
    pCVar31 = param_1 + 400;
    iStack_1c8 = 10;
    do {
      pCVar12 = cocos2d::CCLabelBMFont::labelWithString("+300","damageflyout.fnt");
      *(CCLabelBMFont **)(pCVar31 + -0x2c) = pCVar12;
      cocos2d::CCObject::retain((CCObject *)pCVar12);
      (**(code **)(*(int *)(*(int *)(pCVar31 + -0x2c) + 0x11c) + 0xc))();
      cocos2d::CCNode::setScale(*(CCNode **)(pCVar31 + -0x2c),_DAT_0052c250);
      puVar8 = (undefined4 *)(**(int **)(pCVar31 + -0x2c) + 0x48);
      cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe18,_DAT_0052c6a8,_DAT_0052c6a8);
      (*(code *)*puVar8)();
      (**(code **)(**(int **)(pCVar31 + -0x2c) + 0x78))();
      (**(code **)(*(int *)param_1 + 0xec))();
      pCVar12 = cocos2d::CCLabelBMFont::labelWithString("-300","healingflyout.fnt");
      *(CCLabelBMFont **)pCVar31 = pCVar12;
      cocos2d::CCObject::retain((CCObject *)pCVar12);
      (**(code **)(*(int *)(*(int *)pCVar31 + 0x11c) + 0xc))();
      cocos2d::CCNode::setScale(*(CCNode **)pCVar31,_DAT_0052c250);
      puVar8 = (undefined4 *)(**(int **)pCVar31 + 0x48);
      cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe18,_DAT_0052c6a8,_DAT_0052c6a8);
      (*(code *)*puVar8)();
      (**(code **)(**(int **)pCVar31 + 0x78))();
      (**(code **)(*(int *)param_1 + 0xec))();
      pCVar31 = pCVar31 + 4;
      iStack_1c8 = iStack_1c8 + -1;
    } while (iStack_1c8 != 0);
    pCVar31 = param_1 + 0x1bc;
    iStack_1c8 = 10;
    do {
      puVar8 = operator_new(0xc);
      if (puVar8 == (undefined4 *)0x0) {
        puVar8 = (undefined4 *)0x0;
      }
      else {
        *puVar8 = &PTR_FUN_00521eb0;
        puVar8[1] = 0;
        puVar8[2] = 0;
      }
      *(undefined4 **)pCVar31 = puVar8;
      pCVar7 = cocos2d::CCSprite::spriteWithFile("ScoreTile_Effect.png");
      fVar40 = _DAT_0052c6a8;
      *(CCSprite **)(*(int *)pCVar31 + 8) = pCVar7;
      iVar4 = **(int **)(*(int *)pCVar31 + 8);
      cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe1c,fVar40,fVar40);
      (**(code **)(iVar4 + 0x48))();
      cocos2d::CCObject::retain(*(CCObject **)(*(int *)pCVar31 + 8));
      (**(code **)(*(int *)param_1 + 0xec))();
      pCVar12 = cocos2d::CCLabelBMFont::labelWithString("x1","scoreflyout.fnt");
      *(CCLabelBMFont **)(*(int *)pCVar31 + 4) = pCVar12;
      iVar4 = **(int **)(*(int *)pCVar31 + 4);
      piVar38 = *(int **)(*(int *)pCVar31 + 8);
      pCVar13 = (CCTexture2D *)(**(code **)(**(int **)(*(int *)pCVar31 + 8) + 0x88))();
      iVar14 = (**(code **)(*piVar38 + 0x88))();
      cocos2d::CCPoint::CCPoint
                ((CCPoint *)&stack0xfffffe50,*(float *)pCVar13,
                 *(float *)(iVar14 + 4) * (float)_DAT_0052c130);
      (**(code **)(iVar4 + 0x48))();
      puVar8 = (undefined4 *)(**(int **)(*(int *)pCVar31 + 8) + 0x80);
      cocos2d::CCPoint::CCPoint((CCPoint *)&iStack_1c8,_DAT_0051f768,_DAT_0051f190);
      (*(code *)*puVar8)();
      (**(code **)(**(int **)(*(int *)pCVar31 + 8) + 0xf0))();
      (**(code **)(*(int *)(*(int *)(*(int *)pCVar31 + 8) + 0x108) + 0xc))();
      (**(code **)(**(int **)(*(int *)pCVar31 + 8) + 0x78))();
      pCVar31 = pCVar31 + 4;
      iStack_1c8 = iStack_1c8 + -1;
    } while (iStack_1c8 != 0);
    iStack_1c8 = 0;
    fVar40 = DAT_005a08d8;
    if (0 < (int)DAT_005a08d8) {
      do {
        pCVar7 = cocos2d::CCSprite::spriteWithFile("ActionPoints_Gem.png");
        (*pcVar30)();
        puVar37 = *(undefined1 **)(param_1 + 0x1ec);
        if (&stack0xfffffe18 < puVar37) {
          puVar36 = *(undefined1 **)(param_1 + 0x1e8);
          if (&stack0xfffffe18 < puVar36) goto LAB_0047b71d;
          if (puVar37 == *(undefined1 **)(param_1 + 0x1f0)) {
            uVar15 = (int)puVar37 - *(int *)(param_1 + 0x1e8) >> 2;
            if (0x3ffffffe < uVar15) goto LAB_0047bc3d;
            if ((uint)((int)*(undefined1 **)(param_1 + 0x1f0) - *(int *)(param_1 + 0x1e8) >> 2) <
                uVar15 + 1) {
              FUN_00403590();
              pcVar30 = retain_exref;
            }
          }
          if (*(undefined4 **)(param_1 + 0x1ec) != (undefined4 *)0x0) {
            **(undefined4 **)(param_1 + 0x1ec) =
                 *(undefined4 *)
                  (*(int *)(param_1 + 0x1e8) + ((int)&stack0xfffffe18 - (int)puVar36 >> 2) * 4);
          }
        }
        else {
LAB_0047b71d:
          if (puVar37 == *(undefined1 **)(param_1 + 0x1f0)) {
            uVar15 = (int)puVar37 - *(int *)(param_1 + 0x1e8) >> 2;
            if (0x3ffffffe < uVar15) {
LAB_0047bc3d:
                    /* WARNING: Subroutine does not return */
              std::_Xlength_error("vector<T> too long");
            }
            if ((uint)((int)*(undefined1 **)(param_1 + 0x1f0) - *(int *)(param_1 + 0x1e8) >> 2) <
                uVar15 + 1) {
              FUN_00403590();
              pcVar30 = retain_exref;
            }
          }
          if (*(undefined4 **)(param_1 + 0x1ec) != (undefined4 *)0x0) {
            **(undefined4 **)(param_1 + 0x1ec) = pCVar7;
          }
        }
        *(int *)(param_1 + 0x1ec) = *(int *)(param_1 + 0x1ec) + 4;
        (**(code **)(**(int **)(param_1 + 0x14c) + 0xec))();
        iVar4 = *(int *)pCVar7;
        cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffe40,0.0,0.0);
        (**(code **)(iVar4 + 0x80))();
        (**(code **)((int)*(float *)pCVar13 + 0x20))();
        iStack_1c8 = iStack_1c8 + 1;
      } while (iStack_1c8 < (int)fVar40);
    }
    pcVar29 = "AttackReticle.png";
    pCVar16 = cocos2d::CCTextureCache::sharedTextureCache();
    pCVar17 = cocos2d::CCTextureCache::addImage(pCVar16,pcVar29);
    pCVar22 = (CCTexture2D *)&pcStack_1b8;
    fVar39 = (float)cocos2d::CCTexture2D::getContentSize(pCVar17);
    pCVar17 = (CCTexture2D *)&stack0xfffffe58;
    iVar4 = cocos2d::CCTexture2D::getContentSize(pCStack_1ec);
    pCVar18 = (CCRect *)
              cocos2d::CCRect::CCRect
                        ((CCRect *)&ppcStack_1a4,0.0,0.0,*(float *)pCStack_1ec,*(float *)(iVar4 + 4)
                        );
    pCVar19 = cocos2d::CCSpriteFrame::frameWithTexture(pCVar11,pCVar18);
    *(CCSpriteFrame **)(param_1 + 0x200) = pCVar19;
    (*pcVar30)();
    pCVar19 = *(CCSpriteFrame **)(param_1 + 0x200);
    pcVar29 = "attackReticle";
    pCVar20 = cocos2d::CCSpriteFrameCache::sharedSpriteFrameCache();
    cocos2d::CCSpriteFrameCache::addSpriteFrame(pCVar20,pCVar19,pcVar29);
    pcVar29 = "AttackReticle2.png";
    pCVar16 = cocos2d::CCTextureCache::sharedTextureCache();
    pCVar21 = cocos2d::CCTextureCache::addImage(pCVar16,pcVar29);
    pCVar11 = (CCTexture2D *)&stack0xfffffe40;
    cocos2d::CCTexture2D::getContentSize(pCVar21);
    pCVar21 = (CCTexture2D *)&stack0xfffffe50;
    iVar4 = cocos2d::CCTexture2D::getContentSize(pCVar13);
    pCVar18 = (CCRect *)
              cocos2d::CCRect::CCRect
                        ((CCRect *)&stack0xfffffe54,0.0,0.0,*(float *)pCVar13,*(float *)(iVar4 + 4))
    ;
    pCVar19 = cocos2d::CCSpriteFrame::frameWithTexture(pCVar27,pCVar18);
    *(CCSpriteFrame **)(param_1 + 0x204) = pCVar19;
    (*pcVar30)();
    pCVar19 = *(CCSpriteFrame **)(param_1 + 0x204);
    pcVar29 = "attackReticle2";
    pCVar20 = cocos2d::CCSpriteFrameCache::sharedSpriteFrameCache();
    cocos2d::CCSpriteFrameCache::addSpriteFrame(pCVar20,pCVar19,pcVar29);
    pcVar29 = "NO_Symbol.png";
    pCVar16 = cocos2d::CCTextureCache::sharedTextureCache();
    pCVar13 = cocos2d::CCTextureCache::addImage(pCVar16,pcVar29);
    pCVar27 = (CCTexture2D *)&iStack_1c8;
    cocos2d::CCTexture2D::getContentSize(pCVar13);
    pCVar13 = (CCTexture2D *)&pcStack_1b8;
    iVar4 = cocos2d::CCTexture2D::getContentSize(pCVar22);
    pCVar18 = (CCRect *)
              cocos2d::CCRect::CCRect
                        ((CCRect *)&stack0xfffffe4c,0.0,0.0,*(float *)pCVar22,*(float *)(iVar4 + 4))
    ;
    pCVar19 = cocos2d::CCSpriteFrame::frameWithTexture(pCVar17,pCVar18);
    *(CCSpriteFrame **)(param_1 + 0x208) = pCVar19;
    (*pcVar30)();
    pCVar19 = *(CCSpriteFrame **)(param_1 + 0x208);
    pcVar29 = "attackBlockedReticle";
    pCVar20 = cocos2d::CCSpriteFrameCache::sharedSpriteFrameCache();
    cocos2d::CCSpriteFrameCache::addSpriteFrame(pCVar20,pCVar19,pcVar29);
    pcVar29 = "HealReticle.png";
    pCVar16 = cocos2d::CCTextureCache::sharedTextureCache();
    pCVar22 = cocos2d::CCTextureCache::addImage(pCVar16,pcVar29);
    puVar37 = &stack0xfffffe30;
    cocos2d::CCTexture2D::getContentSize(pCVar22);
    puVar36 = &stack0xfffffe40;
    iVar4 = cocos2d::CCTexture2D::getContentSize(pCVar11);
    pCVar18 = (CCRect *)
              cocos2d::CCRect::CCRect
                        ((CCRect *)&stack0xfffffe44,0.0,0.0,*(float *)pCVar11,*(float *)(iVar4 + 4))
    ;
    pCVar19 = cocos2d::CCSpriteFrame::frameWithTexture(pCVar21,pCVar18);
    *(CCSpriteFrame **)(param_1 + 0x20c) = pCVar19;
    (*pcVar30)();
    pCVar19 = *(CCSpriteFrame **)(param_1 + 0x20c);
    pcVar29 = "healReticle";
    pCVar20 = cocos2d::CCSpriteFrameCache::sharedSpriteFrameCache();
    cocos2d::CCSpriteFrameCache::addSpriteFrame(pCVar20,pCVar19,pcVar29);
    pcVar29 = "AllyReticle01_OutsideRing.png";
    pCVar16 = cocos2d::CCTextureCache::sharedTextureCache();
    pCVar11 = cocos2d::CCTextureCache::addImage(pCVar16,pcVar29);
    cocos2d::CCTexture2D::getContentSize(pCVar11);
    iVar4 = cocos2d::CCTexture2D::getContentSize(pCVar27);
    pCVar18 = (CCRect *)
              cocos2d::CCRect::CCRect
                        ((CCRect *)&puStack_1c4,0.0,0.0,*(float *)pCVar27,*(float *)(iVar4 + 4));
    pCVar19 = cocos2d::CCSpriteFrame::frameWithTexture(pCVar13,pCVar18);
    *(CCSpriteFrame **)(param_1 + 0x210) = pCVar19;
    (*pcVar30)();
    pCVar19 = *(CCSpriteFrame **)(param_1 + 0x210);
    pcVar29 = "abilityReticle";
    pCVar20 = cocos2d::CCSpriteFrameCache::sharedSpriteFrameCache();
    cocos2d::CCSpriteFrameCache::addSpriteFrame(pCVar20,pCVar19,pcVar29);
    pCVar7 = cocos2d::CCSprite::spriteWithFile("ResetFlash.png");
    *(CCSprite **)(param_1 + 0x214) = pCVar7;
    (*pcVar30)();
    iVar4 = **(int **)(param_1 + 0x214);
    cocos2d::CCPoint::CCPoint
              ((CCPoint *)&stack0xfffffdfc,(float)_DAT_0052c130 * fVar39,
               fVar40 * (float)_DAT_0052c130);
    (**(code **)(iVar4 + 0x48))();
    (**(code **)(**(int **)(param_1 + 0x214) + 0x118))();
    (**(code **)(*(int *)(*(int *)(param_1 + 0x214) + 0x108) + 0xc))();
    (**(code **)(*(int *)param_1 + 0xec))();
    pCVar7 = cocos2d::CCSprite::spriteWithFile("Replay_ReplayBar.png");
    *(CCSprite **)(param_1 + 0x224) = pCVar7;
    (*pcVar30)();
    iVar4 = **(int **)(param_1 + 0x224);
    cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffdfc,_DAT_0052c69c,_DAT_0052c5c0);
    (**(code **)(iVar4 + 0x48))();
    (**(code **)(**(int **)(param_1 + 0x224) + 0x78))();
    (**(code **)(*(int *)param_1 + 0xec))();
    uStack_24c = 0x47bbdf;
    pvVar6 = operator_new(0x21c);
    fStack_114._0_1_ = 0x13;
    if (pvVar6 == (void *)0x0) {
      iVar4 = 0;
    }
    else {
      uStack_24c = 0xe;
      pcStack_250 = "ArialRoundedMTBold";
      puVar35 = &DAT_0051b42c;
      uVar23 = cocos2d::CCPoint::CCPoint((CCPoint *)&stack0xfffffdfc,_DAT_0052c698,_DAT_0052c244);
      iVar4 = FUN_00428ad0(pvVar6,"UI_FFButton.png","UI_FFButton.png","UI_FFButton_Pressed.png",
                           uVar23,puVar35);
    }
    fStack_114 = (float)CONCAT31(fStack_114._1_3_,0x12);
    *(int *)(param_1 + 0x228) = iVar4;
    *(undefined1 **)(iVar4 + 0x140) = &LAB_0047ec10;
    *(CCLayer **)(iVar4 + 0x144) = param_1;
    uStack_24c = 0x47bc77;
    (**(code **)(**(int **)(param_1 + 0x228) + 0x78))();
    uStack_24c = 0x1d;
    pcStack_250 = "sound/Generic_Push_Button.mp3";
    FUN_004029a0();
    pcStack_250 = *(char **)(param_1 + 0x228);
    uStack_24c = 1;
    (**(code **)(*(int *)param_1 + 0xec))();
    pCVar7 = cocos2d::CCSprite::spriteWithFile("ScoreTallyBG.png");
    *(CCSprite **)(param_1 + 0x234) = pCVar7;
    (*pcVar30)();
    iVar4 = **(int **)(param_1 + 0x234);
    uVar23 = cocos2d::CCPoint::CCPoint
                       ((CCPoint *)&stack0xfffffdf0,
                        (float)puVar36 * (float)_DAT_0052c130 - (float)_DAT_0052c690,
                        (float)puVar37 - (float)_DAT_0052c368);
    (**(code **)(iVar4 + 0x48))(uVar23);
    (**(code **)(*(int *)param_1 + 0xec))(*(undefined4 *)(param_1 + 0x234),1);
    pOVar34 = (OutlineFillInfo *)0x0;
    pDVar33 = (DropShadowInfo *)0x0;
    pcVar29 = "ArialRoundedMTBold";
    CVar32 = 1;
    fVar40 = _DAT_0052c3cc;
    fVar39 = _DAT_0052c158;
    pCVar24 = (CCSize *)
              cocos2d::CCSize::CCSize((CCSize *)&stack0xfffffdf8,_DAT_0052c4fc,_DAT_0052c324);
    pCVar25 = cocos2d::CCLabelTTF::labelWithString
                        ("+99",pCVar24,CVar32,pcVar29,fVar40,fVar39,pDVar33,pOVar34);
    *(CCLabelTTF **)(param_1 + 0x230) = pCVar25;
    (*pcVar30)();
    iVar4 = **(int **)(param_1 + 0x230);
    piVar38 = *(int **)(param_1 + 0x234);
    pfVar26 = (float *)(**(code **)(*piVar38 + 0x88))();
    iVar14 = (**(code **)(*piVar38 + 0x88))();
    uVar23 = cocos2d::CCPoint::CCPoint
                       ((CCPoint *)&stack0xfffffde4,(float)_DAT_0052c130 * *pfVar26,
                        *(float *)(iVar14 + 4) * (float)_DAT_0052c130);
    (**(code **)(iVar4 + 0x48))(uVar23);
    pcStack_250 = (char *)CONCAT13(pcStack_250._3_1_,0x7fffff);
    (*(code *)**(undefined4 **)(*(int *)(param_1 + 0x230) + 0x108))(&pcStack_250);
    (**(code **)(**(int **)(param_1 + 0x234) + 0xec))(*(undefined4 *)(param_1 + 0x230),1);
    (**(code **)(*(int *)(*(int *)(param_1 + 0x234) + 0x108) + 0xc))(0);
    pcVar29 = "HP_Green.png";
    pCVar16 = cocos2d::CCTextureCache::sharedTextureCache();
    pCVar27 = cocos2d::CCTextureCache::addImage(pCVar16,pcVar29);
    *(CCTexture2D **)(param_1 + 0x238) = pCVar27;
    (*pcVar30)();
    pcVar29 = "HP_Red.png";
    pCVar16 = cocos2d::CCTextureCache::sharedTextureCache();
    pCVar27 = cocos2d::CCTextureCache::addImage(pCVar16,pcVar29);
    *(CCTexture2D **)(param_1 + 0x23c) = pCVar27;
    (*pcVar30)();
    if ((_DAT_005a18a4 & 1) == 0) {
      _DAT_005a18a4 = _DAT_005a18a4 | 1;
      uStack_c = 0x14;
      pppppppuVar28 = operator_new(0x6c);
      pppppppuStack_128 = pppppppuVar28;
      if (pppppppuVar28 == (undefined4 *******)0x0) {
        DAT_005a18a0 = (undefined4 *******)0x0;
        uStack_c = 0x12;
      }
      else {
        *pppppppuVar28 = (undefined4 ******)&PTR_FUN_0051d8fc;
        pppppppuVar28[1] = (undefined4 ******)0x0;
        pppppppuVar28[2] = (undefined4 ******)0x0;
        pppppppuVar28[3] = (undefined4 ******)0x0;
        pppppppuVar28[10] = (undefined4 ******)0xf;
        pppppppuVar28[9] = (undefined4 ******)0x0;
        *(undefined1 *)(pppppppuVar28 + 5) = 0;
        pppppppuVar28[0x11] = (undefined4 ******)0xf;
        pppppppuVar28[0x10] = (undefined4 ******)0x0;
        *(undefined1 *)(pppppppuVar28 + 0xc) = 0;
        pppppppuVar28[0x13] = (undefined4 ******)0x0;
        pppppppuVar28[0x14] = (undefined4 ******)0x0;
        pppppppuVar28[0x15] = (undefined4 ******)0x0;
        uStack_c = 0x19;
        pppppppuVar28[0x18] = (undefined4 ******)0x0;
        pppppppuVar28[0x19] = (undefined4 ******)0xffffffff;
        *(undefined2 *)(pppppppuVar28 + 0x1a) = 0;
        FUN_004385b0();
        uStack_c = 0x12;
        DAT_005a18a0 = pppppppuVar28;
      }
    }
    if (((((-1 < DAT_0059f24c) &&
          (DAT_0059f24c < (int)DAT_005a18a0[0x14] - (int)DAT_005a18a0[0x13] >> 2)) &&
         (*(char *)(DAT_005a18a0 + 0x1a) != '\0')) &&
        ((DAT_005a18a0[0x13][DAT_0059f24c][0x11] != (undefined4 ****)0xffffffff &&
         (DAT_005a18a0[1] + (int)DAT_005a18a0[0x13][DAT_0059f24c][0x11] * 0x1c !=
          (undefined4 ******)0x0)))) &&
       ((*(byte *)(DAT_005a18a0[1] + (int)DAT_005a18a0[0x13][DAT_0059f24c][0x11] * 0x1c + 0x18) >> 3
        & 1) == 0)) {
      uStack_24 = 0xf;
      uStack_28 = 0;
      pvStack_38 = (void *)((uint)pvStack_38 & 0xffffff00);
      if ((_DAT_005a18a4 & 1) == 0) {
        _DAT_005a18a4 = _DAT_005a18a4 | 1;
        uStack_c = 0x1b;
        pppppppuVar28 = operator_new(0x6c);
        pppppppuStack_128 = pppppppuVar28;
        if (pppppppuVar28 == (undefined4 *******)0x0) {
          DAT_005a18a0 = (undefined4 *******)0x0;
        }
        else {
          *pppppppuVar28 = (undefined4 ******)&PTR_FUN_0051d8fc;
          pppppppuVar28[1] = (undefined4 ******)0x0;
          pppppppuVar28[2] = (undefined4 ******)0x0;
          pppppppuVar28[3] = (undefined4 ******)0x0;
          pppppppuVar28[10] = (undefined4 ******)0xf;
          pppppppuVar28[9] = (undefined4 ******)0x0;
          *(undefined1 *)(pppppppuVar28 + 5) = 0;
          pppppppuVar28[0x11] = (undefined4 ******)0xf;
          pppppppuVar28[0x10] = (undefined4 ******)0x0;
          *(undefined1 *)(pppppppuVar28 + 0xc) = 0;
          pppppppuVar28[0x13] = (undefined4 ******)0x0;
          pppppppuVar28[0x14] = (undefined4 ******)0x0;
          pppppppuVar28[0x15] = (undefined4 ******)0x0;
          uStack_c = 0x20;
          pppppppuVar28[0x18] = (undefined4 ******)0x0;
          pppppppuVar28[0x19] = (undefined4 ******)0xffffffff;
          *(undefined2 *)(pppppppuVar28 + 0x1a) = 0;
          FUN_004385b0();
          DAT_005a18a0 = pppppppuVar28;
        }
      }
      uStack_c = 0x1a;
      FUN_00437c80();
      iVar4 = FUN_0049be60();
      pppppppuStack_128 = operator_new(0x1b8);
      uStack_c = 0x21;
      if (pppppppuStack_128 == (undefined4 *******)0x0) {
        this_01 = (CCNode *)0x0;
      }
      else {
        this_01 = (CCNode *)FUN_00498a80();
      }
      CVar1 = DAT_00519e62;
      uStack_c = 0x1a;
      if (this_01 != (CCNode *)0x0) {
        *(undefined2 *)(this_01 + 0x134) = DAT_00519e60;
        this_01[0x136] = CVar1;
        *(int *)(this_01 + 0x10c) = iVar4;
        if (((-1 < iVar4) && (iVar4 < DAT_0059f40c - DAT_0059f408 >> 2)) &&
           (iVar4 = *(int *)(DAT_0059f408 + iVar4 * 4), iVar4 != 0)) {
          FUN_00499090();
          pppppppuStack_128 = *(undefined4 ********)(iVar4 + 0xe4);
          fStack_114 = *(float *)(iVar4 + 0xe0);
          iVar4 = *(int *)this_01;
          pCStack_148 = (CCNode *)0x47c141;
          cocos2d::CCSize::CCSize((CCSize *)&pppppppcStack_fc,fStack_114,(float)pppppppuStack_128);
          (**(code **)(iVar4 + 0x8c))();
        }
        cocos2d::CCNode::scheduleUpdateWithPriority(this_01,1);
        uStack_40 = 0xf;
        uStack_44 = 0;
        pvStack_54 = (void *)((uint)pvStack_54 & 0xffffff00);
        if ((_DAT_005a18a4 & 1) == 0) {
          _DAT_005a18a4 = _DAT_005a18a4 | 1;
          uStack_c = 0x23;
          pppppppuVar28 = operator_new(0x6c);
          pppppppuStack_128 = pppppppuVar28;
          if (pppppppuVar28 == (undefined4 *******)0x0) {
            DAT_005a18a0 = (undefined4 *******)0x0;
          }
          else {
            *pppppppuVar28 = (undefined4 ******)&PTR_FUN_0051d8fc;
            pppppppuVar28[1] = (undefined4 ******)0x0;
            pppppppuVar28[2] = (undefined4 ******)0x0;
            pppppppuVar28[3] = (undefined4 ******)0x0;
            pppppppuVar28[10] = (undefined4 ******)0xf;
            pppppppuVar28[9] = (undefined4 ******)0x0;
            *(undefined1 *)(pppppppuVar28 + 5) = 0;
            pppppppuVar28[0x11] = (undefined4 ******)0xf;
            pppppppuVar28[0x10] = (undefined4 ******)0x0;
            *(undefined1 *)(pppppppuVar28 + 0xc) = 0;
            pppppppuVar28[0x13] = (undefined4 ******)0x0;
            pppppppuVar28[0x14] = (undefined4 ******)0x0;
            pppppppuVar28[0x15] = (undefined4 ******)0x0;
            uStack_c = 0x28;
            pppppppuVar28[0x18] = (undefined4 ******)0x0;
            pppppppuVar28[0x19] = (undefined4 ******)0xffffffff;
            *(undefined2 *)(pppppppuVar28 + 0x1a) = 0;
            FUN_004385b0();
            DAT_005a18a0 = pppppppuVar28;
          }
        }
        uStack_c = 0x22;
        FUN_00437c80();
        FUN_00404120();
        pCStack_148 = (CCNode *)0x0;
        pcStack_14c = (code *)0x47c29d;
        FUN_00499410();
        iVar4 = *(int *)this_01;
        pCStack_148 = (CCNode *)0x47c2b9;
        cocos2d::CCPoint::CCPoint((CCPoint *)&pppppppcStack_fc,_DAT_0052c1b0,_DAT_0052c1b0);
        (**(code **)(iVar4 + 0x48))();
        pcStack_14c = (code *)0x47c2d5;
        pCStack_148 = this_01;
        (**(code **)(*piStack_f0 + 0xec))();
        if (0xf < uStack_40) {
          operator_delete(pvStack_54);
        }
      }
      param_1 = local_ec;
      if (0xf < uStack_24) {
        operator_delete(pvStack_38);
        param_1 = local_ec;
      }
    }
    *(undefined4 *)(param_1 + 0x2d0) = 0xffffffff;
    *(undefined4 *)(param_1 + 0x2d4) = 0xffffffff;
    if (0xf < uStack_78) {
      operator_delete(pvStack_8c);
    }
    uStack_78 = 0xf;
    uStack_7c = 0;
    pvStack_8c = (void *)((uint)pvStack_8c & 0xffffff00);
    if (0xf < uStack_5c) {
      operator_delete(pvStack_70);
    }
  }
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)&local_12c);
  return;
}



