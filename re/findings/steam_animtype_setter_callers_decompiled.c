// ================= 00440010 FUN_00440010 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_00440010(int param_1,undefined4 param_2)

{
  CCNode *this;
  int iVar1;
  int iVar2;
  undefined4 uVar3;
  CCAction *pCVar4;
  int iVar5;
  float10 fVar6;
  float fVar7;
  undefined4 uVar8;
  undefined4 local_18;
  
  if (*(int *)(param_1 + 4) == 0) {
    local_18 = 0;
  }
  else {
    local_18 = *(int *)(param_1 + 4) + -0x18;
  }
  iVar1 = FUN_0043a940(param_2);
  if (iVar1 != 0) {
    iVar5 = *(int *)(iVar1 + 0x290);
    uVar3 = *(undefined4 *)(iVar1 + 0x294);
    if (((-1 < iVar5) && (*(int *)(local_18 + 0x30) != 9)) && (*(int *)(param_1 + 0x28) != 0)) {
      iVar2 = FUN_00443710();
      if (iVar2 != 0) {
        fVar6 = (float10)FUN_004a5900();
        this = *(CCNode **)(param_1 + 0x28);
        fVar7 = (float)(fVar6 * ((float10)1 - (float10)0) + (float10)0);
        uVar8 = _DAT_00519e40;
        uVar3 = FUN_00449220(uVar3,1);
        pCVar4 = (CCAction *)FUN_00497870(iVar5,0,0,_DAT_0052c158,uVar3,fVar7,uVar8);
        cocos2d::CCNode::runAction(this,pCVar4);
      }
    }
    if (-1 < *(int *)(iVar1 + 0x288)) {
      iVar5 = FUN_0043a940(*(undefined4 *)(local_18 + 0x28));
      if (((iVar5 != 0) && (iVar5 = *(int *)(iVar5 + 0x128), -1 < iVar5)) &&
         ((iVar5 < DAT_0059f40c - DAT_0059f408 >> 2 && (*(int *)(DAT_0059f408 + iVar5 * 4) != 0))))
      {
        FUN_0049a880();
      }
    }
    iVar5 = FUN_0043a940(*(undefined4 *)(local_18 + 0x28));
    if (((*(byte *)(iVar5 + 0x199) & 0x20) != 0) && ((*(byte *)(iVar1 + 0x199) & 0x20) != 0)) {
      *(undefined1 *)(param_1 + 0x18c) = 0;
    }
  }
  return;
}



// ================= 0043f000 FUN_0043f000 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0043f000(int param_1)

{
  int iVar1;
  undefined4 uVar2;
  CCAction *pCVar3;
  int iVar4;
  CCAnimate *pCVar5;
  int unaff_ESI;
  bool bVar6;
  float10 fVar7;
  undefined4 uVar8;
  float fVar9;
  undefined4 uVar10;
  undefined4 uVar11;
  CCAnimation *pCVar12;
  undefined4 uVar13;
  undefined4 uVar14;
  
  if (*(int *)(unaff_ESI + 4) == 0) {
    iVar1 = 0;
  }
  else {
    iVar1 = *(int *)(unaff_ESI + 4) + -0x18;
  }
  iVar1 = FUN_0043a940(*(undefined4 *)(iVar1 + 0x28));
  if (((iVar1 == 0) || (iVar1 = *(int *)(iVar1 + 0x128), iVar1 < 0)) ||
     (DAT_0059f40c - DAT_0059f408 >> 2 <= iVar1)) {
    iVar1 = 0;
  }
  else {
    iVar1 = *(int *)(DAT_0059f408 + iVar1 * 4);
  }
  bVar6 = iVar1 != 0;
  if (param_1 == 9) {
    iVar1 = *(int *)(unaff_ESI + 0x44);
    if (iVar1 != 0) {
      if (*(int *)(unaff_ESI + 4) == 0) {
        iVar4 = 0;
      }
      else {
        iVar4 = *(int *)(unaff_ESI + 4) + -0x18;
      }
      iVar4 = FUN_0043a940(*(undefined4 *)(iVar4 + 0x28));
      if ((*(byte *)(iVar4 + 0x199) & 4) == 0) {
        FUN_0043d920(iVar1,0,0,0,1);
      }
    }
    if (bVar6) {
      fVar7 = (float10)FUN_004a5900();
      fVar9 = (float)(fVar7 * ((float10)1 - (float10)0) + (float10)0);
      goto LAB_0043f136;
    }
    (**(code **)(**(int **)(unaff_ESI + 0x28) + 0x20))(_DAT_0052c224);
    pCVar12 = *(CCAnimation **)(unaff_ESI + 0x108);
  }
  else {
    if (param_1 == 10) {
      if (!bVar6) {
        return;
      }
      fVar9 = 0.0;
LAB_0043f136:
      pCVar3 = (CCAction *)FUN_00497870(0x14,1,fVar9,_DAT_0052c158,0xffffffff,0,0);
      cocos2d::CCNode::runAction(*(CCNode **)(unaff_ESI + 0x28),pCVar3);
      return;
    }
    if (*(int *)(unaff_ESI + 0x44) != 0) {
      FUN_0043d920(*(int *)(unaff_ESI + 0x44),0,0,1,0);
    }
    if (bVar6) {
      fVar7 = (float10)FUN_004a5900();
      fVar9 = (float)(fVar7 * ((float10)1 - (float10)0) + (float10)0);
      uVar14 = 0;
      uVar13 = 0;
      uVar11 = 0xffffffff;
      uVar8 = 1;
      uVar10 = _DAT_0052c158;
      uVar2 = FUN_00449220(0,0);
      pCVar3 = (CCAction *)FUN_00497870(uVar2,uVar8,fVar9,uVar10,uVar11,uVar13,uVar14);
      cocos2d::CCNode::runAction(*(CCNode **)(unaff_ESI + 0x28),pCVar3);
      return;
    }
    if (*(int *)(unaff_ESI + 0xbc) == 0) {
      return;
    }
    (**(code **)(**(int **)(unaff_ESI + 0x28) + 0x20))(0);
    pCVar12 = *(CCAnimation **)(unaff_ESI + 0xbc);
  }
  pCVar5 = cocos2d::CCAnimate::actionWithAnimation(pCVar12,false);
  cocos2d::CCNode::runAction(*(CCNode **)(unaff_ESI + 0x28),(CCAction *)pCVar5);
  return;
}



// ================= 0043fae0 FUN_0043fae0 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0043fae0(int param_1,undefined4 param_2)

{
  undefined4 in_EAX;
  int iVar1;
  int iVar2;
  CCAction *pCVar3;
  undefined4 uVar4;
  int iVar5;
  int iVar6;
  CCNode *this;
  float10 fVar7;
  float fVar8;
  undefined4 uVar9;
  int local_18;
  
  iVar1 = FUN_0043a940(in_EAX);
  if (iVar1 != 0) {
    if (*(int *)(param_1 + 4) == 0) {
      local_18 = 0;
    }
    else {
      local_18 = *(int *)(param_1 + 4) + -0x18;
    }
    if ((char)param_2 != '\0') {
      iVar6 = *(int *)(iVar1 + 0x28c);
      iVar5 = *(int *)(iVar1 + 0x294);
      if (((-1 < iVar6) && (this = *(CCNode **)(param_1 + 0x28), this != (CCNode *)0x0)) &&
         (iVar2 = FUN_00443710(), iVar2 != 0)) {
        if (iVar5 == -1) {
          pCVar3 = (CCAction *)FUN_00497870(iVar6,0,0,_DAT_0052c158,0xffffffff,0,_DAT_00519e40);
        }
        else {
          fVar7 = (float10)FUN_004a5900();
          this = *(CCNode **)(param_1 + 0x28);
          fVar8 = (float)(fVar7 * ((float10)1 - (float10)0) + (float10)0);
          uVar9 = _DAT_00519e40;
          uVar4 = FUN_00449220(iVar5,1);
          pCVar3 = (CCAction *)FUN_00497870(iVar6,0,0,_DAT_0052c158,uVar4,fVar8,uVar9);
        }
        cocos2d::CCNode::runAction(this,pCVar3);
      }
    }
    iVar6 = *(int *)(iVar1 + 0x288);
    if (((-1 < iVar6) && (iVar5 = FUN_0043a940(*(undefined4 *)(local_18 + 0x28)), iVar5 != 0)) &&
       ((iVar5 = *(int *)(iVar5 + 0x128), -1 < iVar5 &&
        ((iVar5 < DAT_0059f40c - DAT_0059f408 >> 2 && (*(int *)(DAT_0059f408 + iVar5 * 4) != 0))))))
    {
      FUN_0049a830(iVar6);
    }
    iVar6 = FUN_0043a940(*(undefined4 *)(local_18 + 0x28));
    if (((*(byte *)(iVar6 + 0x199) & 0x20) != 0) && ((*(byte *)(iVar1 + 0x199) & 0x20) != 0)) {
      *(undefined1 *)(param_1 + 0x18c) = 1;
    }
    if ((*(int *)(iVar1 + 0x1fc) != 0) && (*(int *)(*(int *)(iVar1 + 0x1fc) + 0x18) != -1)) {
      FUN_0043f490(param_2,0);
    }
  }
  return;
}



// ================= 00431670 FUN_00431670 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall
FUN_00431670(int param_1,undefined4 param_2,undefined4 param_3,float *param_4,float param_5)

{
  void *pvVar1;
  int in_EAX;
  undefined4 uVar2;
  undefined4 uVar3;
  CCFadeIn *pCVar4;
  CCMoveTo *pCVar5;
  CCPoint *pCVar6;
  CCMoveTo *pCVar7;
  CCFadeOut *pCVar8;
  CCFiniteTimeAction *pCVar9;
  CCDelayTime *pCVar10;
  int iVar11;
  CCSequence *pCVar12;
  CCScaleTo *pCVar13;
  undefined4 *puVar14;
  int *piVar15;
  CCNode *this;
  float fVar16;
  undefined4 uVar17;
  CCCallFuncND *pCVar18;
  CCPoint local_2c [8];
  float local_24;
  float local_20;
  undefined4 local_1c;
  float local_18;
  CCSequence *local_14;
  CCCallFuncND *local_10;
  CCFiniteTimeAction *local_c;
  
  iVar11 = *(int *)(in_EAX + 0x14);
  if ((((-1 < param_1) && (param_1 < *(int *)(iVar11 + 0x44) - *(int *)(iVar11 + 0x40) >> 2)) &&
      (pvVar1 = *(void **)(*(int *)(iVar11 + 0x40) + param_1 * 4), pvVar1 != (void *)0x0)) &&
     ((*(int *)((int)pvVar1 + 0x1c) != 0 && (*(int *)(*(int *)((int)pvVar1 + 0x1c) + 0x28) != 0))))
  {
    piVar15 = *(int **)(iVar11 + 0x9c);
    uVar2 = (**(code **)(*piVar15 + 0xa8))(param_2);
    (**(code **)(*(int *)((int)pvVar1 + 0x18) + 0x24))(uVar2);
    (**(code **)(*piVar15 + 0x38))(&local_24,param_2,1);
    local_10 = cocos2d::CCCallFuncND::actionWithTarget
                         (DAT_0059edb8,(_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,pvVar1);
    if (*(int *)((int)pvVar1 + 0x1c) == 0) {
      local_c = (CCFiniteTimeAction *)0x0;
    }
    else {
      local_c = *(CCFiniteTimeAction **)(*(int *)((int)pvVar1 + 0x1c) + 0x28);
    }
    uVar17 = 0;
    uVar2 = _DAT_00519e40;
    uVar3 = FUN_00449220(0,0);
    local_c = (CCFiniteTimeAction *)FUN_00497870(6,0,0,_DAT_0052c158,uVar3,uVar17,uVar2);
    pCVar4 = cocos2d::CCFadeIn::actionWithDuration(_DAT_0052c284);
    pCVar5 = cocos2d::CCMoveTo::actionWithDuration(_DAT_0052c284,(CCPoint *)&local_24);
    pCVar6 = (CCPoint *)cocos2d::CCPoint::CCPoint(local_2c,_DAT_0052c640,_DAT_0052c640);
    pCVar7 = cocos2d::CCMoveTo::actionWithDuration(_DAT_0052c284,pCVar6);
    pCVar8 = cocos2d::CCFadeOut::actionWithDuration(_DAT_00519e90);
    pCVar9 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar8,pCVar7,pCVar5,pCVar4);
    pCVar10 = cocos2d::CCDelayTime::actionWithDuration(param_5);
    local_14 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar10,pCVar9);
    iVar11 = FUN_0043a940(*(undefined4 *)((int)pvVar1 + 0x28));
    if (((iVar11 != 0) && (iVar11 = *(int *)(iVar11 + 0x128), -1 < iVar11)) &&
       ((iVar11 < DAT_0059f40c - DAT_0059f408 >> 2 && (*(int *)(DAT_0059f408 + iVar11 * 4) != 0))))
    {
      if (*(int *)((int)pvVar1 + 0x1c) == 0) {
        this = (CCNode *)0x0;
      }
      else {
        this = *(CCNode **)(*(int *)((int)pvVar1 + 0x1c) + 0x28);
      }
      uVar2 = 0;
      pCVar18 = local_10;
      pCVar10 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f070);
      pCVar12 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)local_14,local_c);
      pCVar13 = cocos2d::CCScaleTo::actionWithDuration(_DAT_00519ebc,1.0);
      pCVar9 = cocos2d::CCSequence::actions
                         ((CCFiniteTimeAction *)pCVar13,pCVar12,pCVar10,pCVar18,uVar2);
      cocos2d::CCNode::runAction(this,(CCAction *)pCVar9);
    }
    (**(code **)(*piVar15 + 0x38))(&local_1c,param_3,1);
    local_18 = local_18 - (float)_DAT_0052c268;
    if (*(int *)((int)pvVar1 + 0x1c) == 0) {
      piVar15 = (int *)0x0;
    }
    else {
      piVar15 = *(int **)(*(int *)((int)pvVar1 + 0x1c) + 0x28);
    }
    uVar2 = 0;
    fVar16 = param_5;
    (**(code **)(*piVar15 + 0x10))(param_5,0);
    FUN_00434ff0(&local_1c,fVar16,uVar2);
    puVar14 = (undefined4 *)
              cocos2d::CCPoint::CCPoint(local_2c,local_24,local_20 - (float)_DAT_0052c268);
    local_1c = *puVar14;
    local_18 = (float)puVar14[1];
    if (*(int *)((int)pvVar1 + 0x1c) == 0) {
      piVar15 = (int *)0x0;
    }
    else {
      piVar15 = *(int **)(*(int *)((int)pvVar1 + 0x1c) + 0x28);
    }
    uVar2 = 0;
    fVar16 = param_5;
    (**(code **)(*piVar15 + 0x10))(param_5,0);
    FUN_00434ff0(&local_1c,fVar16,uVar2);
    *param_4 = param_5;
  }
  return;
}



// ================= 00449820 FUN_00449820 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_00449820(void *param_1,int param_2,int *param_3,float param_4,int *param_5)

{
  char cVar1;
  int *in_EAX;
  int *piVar2;
  CCSequence *pCVar3;
  CCScaleTo *pCVar4;
  CCEaseOut *pCVar5;
  CCFadeIn *pCVar6;
  CCRotateTo *pCVar7;
  undefined2 extraout_var;
  uint3 uVar33;
  CCFiniteTimeAction *pCVar8;
  CCCallFuncND *pCVar9;
  CCPoint *pCVar10;
  CCMoveTo *pCVar11;
  CCEaseSineIn *pCVar12;
  CCSpawn *pCVar13;
  undefined4 *puVar14;
  CCAnimate *pCVar15;
  CCRotateTo *pCVar16;
  CCMoveBy *pCVar17;
  CCJumpTo *pCVar18;
  CCObject *pCVar19;
  CCMoveBy *pCVar20;
  CCRepeat *pCVar21;
  CCFadeOut *pCVar22;
  int iVar23;
  CCAnimate *pCVar24;
  CCDelayTime *pCVar25;
  CCAction *pCVar26;
  CCJumpBy *pCVar27;
  CCRotateBy *pCVar28;
  int iVar29;
  undefined4 uVar30;
  CCDelayTime *pCVar31;
  CCFiniteTimeAction *pCVar32;
  undefined4 unaff_ESI;
  CCNode *pCVar34;
  float10 fVar35;
  float fVar36;
  undefined1 *puVar37;
  float fVar38;
  CCAnimation *pCVar39;
  uint uVar40;
  undefined4 uVar41;
  undefined4 uVar42;
  CCNode *pCStack_94;
  CCNode *local_90;
  CCAnimation *pCStack_8c;
  undefined8 uStack_88;
  CCFiniteTimeAction *apCStack_80 [2];
  CCCallFuncND *pCStack_78;
  CCDelayTime *pCStack_74;
  int iStack_70;
  CCAnimation *pCStack_6c;
  CCAnimation *pCStack_68;
  undefined4 uStack_64;
  CCEaseOut *apCStack_60 [2];
  undefined1 auStack_58 [8];
  CCPoint aCStack_50 [8];
  undefined1 auStack_48 [8];
  undefined1 auStack_40 [8];
  undefined1 auStack_38 [8];
  CCPoint aCStack_30 [8];
  undefined1 auStack_28 [8];
  CCPoint aCStack_20 [8];
  CCPoint aCStack_18 [8];
  CCPoint aCStack_10 [12];
  
  if (*(int *)((int)param_1 + 0x44) == 0) {
    return;
  }
  if (*(int *)((int)param_1 + 0x1c) == 0) {
    return;
  }
  piVar2 = *(int **)(*(int *)((int)param_1 + 0x1c) + 0x28);
  if (piVar2 == (int *)0x0) {
    return;
  }
  _CIsqrt();
  pCStack_68 = (CCAnimation *)FUN_004f30a0();
  cVar1 = (**(code **)(*piVar2 + 0x34))();
  pCStack_78 = (CCCallFuncND *)_DAT_0052c158;
  if (cVar1 == '\0') {
    pCStack_78 = (CCCallFuncND *)0x3f800000;
  }
  apCStack_60[0] = (CCEaseOut *)0x0;
  pCStack_6c = (CCAnimation *)0x0;
  cVar1 = FUN_00449720(param_3,in_EAX,apCStack_60,&pCStack_6c);
  if (cVar1 == '\0') {
    return;
  }
  cVar1 = (**(code **)(**(int **)((int)param_1 + 0x20) + 0x38))();
  uStack_88._0_4_ = _DAT_00519ebc;
  if (cVar1 == '\0') {
    uStack_88._0_4_ = (CCAnimation *)0x0;
  }
  pCStack_74 = cocos2d::CCDelayTime::actionWithDuration((float)(CCAnimation *)uStack_88);
  switch(param_2) {
  case 0:
  case 1:
  case 3:
  case 0x33:
    iVar29 = FUN_00443710();
    if (iVar29 != 0) {
      iVar29 = FUN_00443710();
      if (((*(int **)(iVar29 + 0x18) != (int *)0x0) &&
          (iVar29 = **(int **)(iVar29 + 0x18), -1 < iVar29)) &&
         ((iVar29 < DAT_0059f484 - DAT_0059f480 >> 2 && (*(int *)(DAT_0059f480 + iVar29 * 4) != 0)))
         ) {
        (**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))(apCStack_80);
        FUN_004496a0();
        if (*(int *)((int)param_1 + 0x1c) == 0) {
          piVar2 = (int *)0x0;
        }
        else {
          piVar2 = *(int **)(*(int *)((int)param_1 + 0x1c) + 0x28);
        }
        (**(code **)(*piVar2 + 0x48))(&pCStack_8c);
        fVar35 = (float10)FUN_004a5900();
        if (*(int *)((int)param_1 + 0x1c) == 0) {
          pCVar34 = (CCNode *)0x0;
        }
        else {
          pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
        }
        pCVar32 = (CCFiniteTimeAction *)
                  FUN_00497870(param_2,1,(float)(fVar35 * ((float10)1 - (float10)0) + (float10)0),
                               _DAT_0052c158,0xffffffff,0,_DAT_00519e40);
        pCVar31 = cocos2d::CCDelayTime::actionWithDuration(param_4);
        pCVar3 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar31,pCVar32);
        cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar3);
        return;
      }
    }
    if ((*(int *)((int)param_1 + 0x1c) != 0) &&
       (*(int *)(*(int *)((int)param_1 + 0x1c) + 0x28) != 0)) {
      FUN_004496a0();
      if (*(int *)((int)param_1 + 0x1c) == 0) {
        pCVar34 = (CCNode *)0x0;
      }
      else {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      pCVar4 = cocos2d::CCScaleTo::actionWithDuration((float)_DAT_00519e90,1.0);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar4);
      return;
    }
    break;
  default:
    FUN_004496a0();
    iVar29 = FUN_00443710();
    if (iVar29 != 0) {
      pCVar34 = (CCNode *)0x0;
      if (*(int *)((int)param_1 + 0x1c) != 0) {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      uVar42 = 0;
      uVar41 = 0;
      fVar36 = _DAT_00519e40;
      uVar30 = FUN_00449220(0,1);
      uVar30 = FUN_00497870(param_2,0,0,_DAT_0052c158,uVar30,uVar41,fVar36,uVar42);
      pCVar31 = cocos2d::CCDelayTime::actionWithDuration(param_4);
      pCVar32 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar31,uVar30);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
    }
    break;
  case 5:
  case 6:
  case 0x23:
    FUN_004496a0();
    if (*(int *)((int)param_1 + 0x1c) == 0) {
      pCVar34 = (CCNode *)0x0;
    }
    else {
      pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
    }
    cocos2d::CCNode::setScale(pCVar34,_DAT_0052c288);
    FUN_00443570(0xff);
    (**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))(apCStack_80,param_3,1);
    iVar29 = FUN_00443710();
    if (iVar29 == 0) {
LAB_00449b79:
      pCVar39 = *(CCAnimation **)(*(int *)((int)param_1 + 0x1c) + 0xbc + param_2 * 4);
      if (pCVar39 == (CCAnimation *)0x0) {
        pCVar15 = (CCAnimate *)cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f190);
      }
      else {
        pCVar15 = cocos2d::CCAnimate::actionWithDuration(_DAT_0051f190,pCVar39,false);
      }
    }
    else {
      iVar29 = FUN_00443710();
      if ((((*(int **)(iVar29 + 0x18) == (int *)0x0) ||
           (iVar29 = **(int **)(iVar29 + 0x18), iVar29 < 0)) ||
          (DAT_0059f484 - DAT_0059f480 >> 2 <= iVar29)) ||
         (*(int *)(DAT_0059f480 + iVar29 * 4) == 0)) goto LAB_00449b79;
      fVar35 = (float10)FUN_004a5900();
      fVar36 = (float)(fVar35 * ((float10)1 - (float10)0) + (float10)0);
      fVar38 = _DAT_00519e40;
      uVar30 = FUN_00449220(0,1);
      pCVar15 = (CCAnimate *)FUN_00497870(param_2,0,0,_DAT_0052c158,uVar30,fVar36,fVar38);
    }
    pCVar4 = cocos2d::CCScaleTo::actionWithDuration((float)_DAT_00519e90,1.0);
    pCVar13 = cocos2d::CCSpawn::actionOneTwo
                        ((CCFiniteTimeAction *)pCVar4,(CCFiniteTimeAction *)pCVar15);
    fVar36 = _DAT_0052c12c;
    pCVar11 = cocos2d::CCMoveTo::actionWithDuration(_DAT_0052c538,(CCPoint *)&pCStack_8c);
    pCVar5 = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar11,fVar36);
    pCVar9 = cocos2d::CCCallFuncND::actionWithTarget
                       (*(CCObject **)((int)param_1 + 0x20),
                        (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,param_1);
    if (*(int *)((int)param_1 + 0x1c) == 0) {
      pCStack_94 = (CCNode *)0x0;
    }
    else {
      pCStack_94 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
    }
    uVar30 = 0;
    pCVar13 = cocos2d::CCSpawn::actionOneTwo
                        ((CCFiniteTimeAction *)pCVar13,(CCFiniteTimeAction *)pCVar5);
    pCVar32 = cocos2d::CCSequence::actions
                        ((CCFiniteTimeAction *)pCVar13,apCStack_80[0],pCVar9,uVar30);
    cocos2d::CCNode::runAction(pCStack_94,(CCAction *)pCVar32);
    cVar1 = (**(code **)(*(int *)((int)param_1 + 0x18) + 0x18))();
    if ((cVar1 != '\0') &&
       (pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x2c), pCVar34 != (CCNode *)0x0)) {
      pCVar6 = cocos2d::CCFadeIn::actionWithDuration((float)_DAT_00519e90);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar6);
      return;
    }
    break;
  case 8:
    FUN_004496a0();
    fVar36 = _DAT_0052c12c;
    pCVar4 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c538,1.0);
    uStack_88._0_4_ =
         (CCAnimation *)cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar4,fVar36);
    pCStack_78 = cocos2d::CCCallFuncND::actionWithTarget
                           (*(CCObject **)((int)param_1 + 0x20),
                            (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,param_1);
    if (*(int *)(*(int *)((int)param_1 + 0x1c) + 0xdc) != 0) {
      puVar37 = auStack_58;
      pCVar10 = (CCPoint *)(**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))();
      pCVar18 = cocos2d::CCJumpTo::actionWithDuration
                          ((float)(int)pCStack_74 * (float)_DAT_0052c5d0,pCVar10,(float)puVar37,
                           (int)in_EAX);
      pCVar16 = cocos2d::CCRotateTo::actionWithDuration(_DAT_00519e40,_DAT_0052c614);
      pCVar7 = cocos2d::CCRotateTo::actionWithDuration(_DAT_00519e40,_DAT_0052c498);
      pCVar3 = cocos2d::CCSequence::actionOneTwo
                         ((CCFiniteTimeAction *)pCVar7,(CCFiniteTimeAction *)pCVar16);
      pCVar21 = cocos2d::CCRepeat::actionWithAction((CCFiniteTimeAction *)pCVar3,(uint)pCStack_74);
      pCVar13 = cocos2d::CCSpawn::actionOneTwo
                          ((CCFiniteTimeAction *)pCVar18,(CCFiniteTimeAction *)pCVar21);
      iVar29 = *(int *)((int)param_1 + 0x1c);
      pCStack_6c = *(CCAnimation **)(iVar29 + 0xdc);
      if (iVar29 == 0) {
        pCVar34 = (CCNode *)0x0;
      }
      else {
        pCVar34 = *(CCNode **)(iVar29 + 0x28);
      }
      uVar41 = 0;
      uVar30 = uStack_88._4_4_;
      pCVar16 = cocos2d::CCRotateTo::actionWithDuration(_DAT_00519ee4,0.0);
      pCVar32 = cocos2d::CCSequence::actions
                          ((CCFiniteTimeAction *)pCStack_94,pCVar13,pCVar16,apCStack_80[0],uVar30,
                           uVar41);
      pCVar15 = cocos2d::CCAnimate::actionWithDuration((float)_DAT_00519e90,pCStack_6c,false);
      pCVar13 = cocos2d::CCSpawn::actionOneTwo((CCFiniteTimeAction *)pCVar15,pCVar32);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar13);
      return;
    }
    iVar29 = FUN_00443710();
    if (iVar29 != 0) {
      pCVar10 = (CCPoint *)(**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))(auStack_48);
      pCVar11 = cocos2d::CCMoveTo::actionWithDuration
                          ((float)(int)pCStack_74 * (float)_DAT_0052c5d0,pCVar10);
      pCStack_74 = (CCDelayTime *)
                   cocos2d::CCEaseSineInOut::actionWithAction((CCActionInterval *)pCVar11);
      fVar35 = (float10)FUN_004a5900();
      fVar36 = (float)(fVar35 * ((float10)1 - (float10)0) + (float10)0);
      uVar33 = (uint3)(CONCAT22(extraout_var,
                                (ushort)(0.0 < fVar36) << 8 | (ushort)NAN(fVar36) << 10 |
                                (ushort)(fVar36 == 0.0) << 0xe) >> 8);
      if (fVar36 == 0.0) {
        iVar29 = (uint)uVar33 << 8;
      }
      else {
        iVar29 = CONCAT31(uVar33,1);
      }
      if (*(int *)((int)param_1 + 0x1c) == 0) {
        pCVar34 = (CCNode *)0x0;
      }
      else {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      uVar42 = 0;
      fVar36 = _DAT_00519e40;
      pCVar9 = pCStack_78;
      uVar30 = uStack_88._4_4_;
      uVar41 = FUN_00449220(0,1);
      uVar30 = FUN_004979a0(uVar41,iVar29,fVar36,pCVar9,apCStack_80[0],uVar30,uVar42);
      pCVar32 = cocos2d::CCSequence::actions
                          ((CCFiniteTimeAction *)pCStack_94,pCStack_6c,pCStack_74,uVar30);
      pCVar8 = (CCFiniteTimeAction *)FUN_004979a0(8,1,_DAT_00519e40);
      pCVar13 = cocos2d::CCSpawn::actionOneTwo(pCVar8,pCVar32);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar13);
      return;
    }
    puVar37 = auStack_28;
    pCVar10 = (CCPoint *)(**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))();
    pCVar18 = cocos2d::CCJumpTo::actionWithDuration
                        ((float)(int)pCStack_74 * (float)_DAT_0052c5d0,pCVar10,(float)puVar37,
                         (int)in_EAX);
    pCVar16 = cocos2d::CCRotateTo::actionWithDuration(_DAT_00519e40,_DAT_0052c614);
    pCVar7 = cocos2d::CCRotateTo::actionWithDuration(_DAT_00519e40,_DAT_0052c498);
    pCVar3 = cocos2d::CCSequence::actionOneTwo
                       ((CCFiniteTimeAction *)pCVar7,(CCFiniteTimeAction *)pCVar16);
    pCVar21 = cocos2d::CCRepeat::actionWithAction((CCFiniteTimeAction *)pCVar3,(uint)pCStack_74);
    pCVar13 = cocos2d::CCSpawn::actionOneTwo
                        ((CCFiniteTimeAction *)pCVar18,(CCFiniteTimeAction *)pCVar21);
    if (*(int *)((int)param_1 + 0x1c) == 0) {
      pCVar34 = (CCNode *)0x0;
    }
    else {
      pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
    }
    uVar41 = 0;
    uVar30 = uStack_88._4_4_;
    pCVar16 = cocos2d::CCRotateTo::actionWithDuration(_DAT_00519ee4,0.0);
    pCVar32 = cocos2d::CCSequence::actions
                        ((CCFiniteTimeAction *)pCStack_94,pCVar13,pCVar16,apCStack_80[0],uVar30,
                         uVar41);
    cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
    return;
  case 9:
  case 10:
  case 0xb:
  case 0xc:
  case 0xd:
  case 0xe:
  case 0x22:
  case 0x27:
  case 0x32:
    apCStack_80[0] = (CCFiniteTimeAction *)FUN_00449220(param_2,0);
    FUN_004496a0();
    pCVar9 = cocos2d::CCCallFuncND::actionWithTarget
                       (*(CCObject **)((int)param_1 + 0x20),
                        (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,param_1);
    iVar29 = FUN_00443710();
    if (iVar29 != 0) {
      pCVar4 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c1c8,1.0);
      uVar41 = 1;
      fVar36 = _DAT_00519e40;
      uVar30 = FUN_00449220(0,0);
      pCVar32 = (CCFiniteTimeAction *)FUN_004979a0(uVar30,uVar41,fVar36);
      pCStack_78 = (CCCallFuncND *)
                   cocos2d::CCSpawn::actionOneTwo(pCVar32,(CCFiniteTimeAction *)pCVar4);
      uStack_88._0_4_ = (CCAnimation *)0xffffffff;
      uStack_88._4_4_ = (CCFiniteTimeAction *)0xffffffff;
      cVar1 = FUN_0043d560();
      if (cVar1 == '\0') {
        pCStack_74 = (CCDelayTime *)*param_5;
        iStack_70 = param_5[1];
      }
      else {
        pCStack_74 = (CCDelayTime *)*param_3;
        iStack_70 = param_3[1];
      }
      uStack_88._0_4_ = (CCAnimation *)((float)(int)pCStack_68 * (float)_DAT_0052c2a8);
      if (param_2 == 0x32) {
        iVar29 = FUN_00443710();
        iVar29 = *(int *)(iVar29 + 200);
        if (iVar29 != 0) {
          if ((_DAT_005a3240 & 1) == 0) {
            _DAT_005a3240 = _DAT_005a3240 | 1;
            DAT_005a3230 = (int *)0x0;
            DAT_005a3234 = 0;
            _DAT_005a3238 = 0;
            _atexit((_func_4879 *)&LAB_0050b280);
          }
          FUN_004365b0();
          FUN_00498590(iVar29,4);
          if ((DAT_005a3234 - (int)DAT_005a3230 >> 2 != 0) && (*DAT_005a3230 != 0)) {
            uStack_88._0_4_ = *(CCAnimation **)(*DAT_005a3230 + 4);
          }
        }
      }
      pCVar10 = (CCPoint *)
                (**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))(auStack_38,&pCStack_74,1);
      pCVar11 = cocos2d::CCMoveTo::actionWithDuration((float)pCStack_94,pCVar10);
      pCVar12 = cocos2d::CCEaseSineIn::actionWithAction((CCActionInterval *)pCVar11);
      uVar41 = 0;
      fVar36 = _DAT_00519e40;
      uVar30 = FUN_00449220(0,1);
      pCVar32 = (CCFiniteTimeAction *)
                FUN_00497870(pCStack_8c,0,0,_DAT_0052c158,uVar30,uVar41,fVar36);
      pCVar13 = cocos2d::CCSpawn::actionOneTwo((CCFiniteTimeAction *)pCVar12,pCVar32);
      iVar29 = FUN_0043a940(*(undefined4 *)((int)param_1 + 0x28));
      fVar36 = _DAT_00519ee4;
      if (*(char *)(*(int *)(iVar29 + 0x204) + 0x73) != '\0') {
        fVar36 = _DAT_0051f070;
      }
      pCVar31 = cocos2d::CCDelayTime::actionWithDuration(fVar36);
      if (*(int *)((int)param_1 + 0x1c) == 0) {
        pCVar34 = (CCNode *)0x0;
      }
      else {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      pCVar32 = cocos2d::CCSequence::actions
                          (uStack_88._4_4_,pCStack_6c,pCVar13,pCStack_78,pCVar31,unaff_ESI,0);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
      return;
    }
    if (*(int *)((int)param_1 + 0x1c) == 0) {
      piVar2 = (int *)0x0;
    }
    else {
      piVar2 = *(int **)(*(int *)((int)param_1 + 0x1c) + 0x28);
    }
    puVar14 = (undefined4 *)(**(code **)(*piVar2 + 0x44))();
    pCStack_68 = (CCAnimation *)*puVar14;
    uStack_64 = puVar14[1];
    iVar29 = FUN_00449220(0,0);
    pCVar39 = *(CCAnimation **)(*(int *)((int)param_1 + 0x1c) + 0xbc + iVar29 * 4);
    pCVar4 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c1c8,1.0);
    pCVar15 = cocos2d::CCAnimate::actionWithDuration(_DAT_0052c1c8,pCVar39,false);
    pCStack_6c = (CCAnimation *)
                 cocos2d::CCSpawn::actionOneTwo
                           ((CCFiniteTimeAction *)pCVar15,(CCFiniteTimeAction *)pCVar4);
    apCStack_80[0] = (CCFiniteTimeAction *)((float)pCStack_78 * (float)_DAT_0052c638);
    uStack_88 = (double)(float)apCStack_80[0];
    fVar36 = _DAT_0052c12c;
    pCVar16 = cocos2d::CCRotateTo::actionWithDuration(_DAT_00519e40,(float)apCStack_80[0]);
    apCStack_80[0] = (CCFiniteTimeAction *)(float)uStack_88;
    pCVar10 = (CCPoint *)cocos2d::CCPoint::CCPoint(aCStack_18,(float)apCStack_80[0],0.0);
    pCVar17 = cocos2d::CCMoveBy::actionWithDuration(_DAT_0052c1cc,pCVar10);
    pCVar13 = cocos2d::CCSpawn::actionOneTwo
                        ((CCFiniteTimeAction *)pCVar17,(CCFiniteTimeAction *)pCVar16);
    apCStack_60[0] = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar13,fVar36);
    pCVar16 = cocos2d::CCRotateTo::actionWithDuration((float)_DAT_00519e90,0.0);
    apCStack_80[0] = (CCFiniteTimeAction *)((float)pCStack_78 * (float)_DAT_0052c120);
    pCVar10 = (CCPoint *)cocos2d::CCPoint::CCPoint(aCStack_50,(float)apCStack_80[0],0.0);
    pCVar17 = cocos2d::CCMoveBy::actionWithDuration((float)_DAT_00519e90,pCVar10);
    pCVar13 = cocos2d::CCSpawn::actionOneTwo
                        ((CCFiniteTimeAction *)pCVar17,(CCFiniteTimeAction *)pCVar16);
    uStack_88 = (double)CONCAT44(uStack_88._4_4_,pCVar13);
    apCStack_80[0] =
         (CCFiniteTimeAction *)
         cocos2d::CCAnimate::actionWithDuration
                   (_DAT_0052c1cc,*(CCAnimation **)(*(int *)((int)param_1 + 0x1c) + 0xe0),false);
    iVar29 = FUN_00449220(0,0);
    pCVar15 = cocos2d::CCAnimate::actionWithDuration
                        ((float)_DAT_00519e90,
                         *(CCAnimation **)(*(int *)((int)param_1 + 0x1c) + 0xbc + iVar29 * 4),false)
    ;
    pCVar11 = cocos2d::CCMoveTo::actionWithDuration((float)_DAT_00519e90,(CCPoint *)&pCStack_68);
    pCVar13 = cocos2d::CCSpawn::actionOneTwo
                        ((CCFiniteTimeAction *)pCVar11,(CCFiniteTimeAction *)pCVar15);
    pCVar31 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f190);
    if (*(int *)((int)param_1 + 0x1c) == 0) {
      pCVar34 = (CCNode *)0x0;
    }
    else {
      pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
    }
    pCVar32 = cocos2d::CCSequence::actions
                        ((CCFiniteTimeAction *)pCStack_6c,apCStack_60[0],(CCAnimation *)uStack_88,
                         apCStack_80[0],pCVar13,pCVar31,pCStack_74,pCVar9,0);
    cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
    return;
  case 0xf:
  case 0x10:
  case 0x11:
  case 0x12:
    FUN_004496a0();
    (**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))(apCStack_60);
    FUN_0044dfb0();
    pCStack_94 = (CCNode *)FUN_004f30a0();
    iVar29 = FUN_004491e0();
    if (iVar29 != 0) {
      pCStack_94 = (CCNode *)FUN_004f30a0();
    }
    apCStack_80[0] = _DAT_00519e90;
    if ((*(int *)(*(int *)((int)param_1 + 0x20) + 100) != 0) &&
       (cVar1 = FUN_00429d90(), cVar1 != '\0')) {
      fVar35 = (float10)FUN_00431590();
      apCStack_80[0] = (CCFiniteTimeAction *)(float)fVar35;
      iVar29 = FUN_00456c30();
      if (iVar29 != 0) {
        uVar30 = *(undefined4 *)(iVar29 + 0x28);
        iVar29 = FUN_0043a940(uVar30);
        if (iVar29 != 0) {
          iVar29 = FUN_0043a940(uVar30);
          if ((*(int *)(iVar29 + 0x204) != 0) &&
             (*(char *)(*(int *)(iVar29 + 0x204) + 0x73) != '\0')) {
            fVar36 = _DAT_0052c158;
            if (*param_3 < *in_EAX) {
              fVar36 = 1.0;
            }
            pCVar18 = cocos2d::CCJumpTo::actionWithDuration
                                ((float)apCStack_80[0],(CCPoint *)&pCStack_6c,_DAT_0052c4a8,1);
            pCStack_8c = (CCAnimation *)(fVar36 * (float)_DAT_0052c618);
            pCVar28 = cocos2d::CCRotateBy::actionWithDuration
                                ((float)apCStack_80[0],(float)pCStack_8c);
            pCVar32 = (CCFiniteTimeAction *)
                      cocos2d::CCSpawn::actionOneTwo
                                ((CCFiniteTimeAction *)pCVar28,(CCFiniteTimeAction *)pCVar18);
            if (pCVar32 != (CCFiniteTimeAction *)0x0) goto LAB_0044a5fa;
          }
        }
      }
    }
    uStack_88._0_4_ = pCStack_68;
    pCStack_8c = pCStack_6c;
    pCVar32 = (CCFiniteTimeAction *)FUN_004497f0(apCStack_80[0]);
LAB_0044a5fa:
    uVar41 = 0;
    fVar36 = _DAT_00519e40;
    uVar30 = FUN_00449220(0,1);
    uVar30 = FUN_00497870(param_2,0,0,_DAT_0052c158,uVar30,uVar41,fVar36);
    iVar29 = *(int *)((int)param_1 + 0x1c);
    if (iVar29 == 0) {
      pCVar19 = (CCObject *)0x0;
      pCVar34 = (CCNode *)0x0;
    }
    else {
      pCVar19 = *(CCObject **)(iVar29 + 0x28);
      pCVar34 = *(CCNode **)(iVar29 + 0x28);
    }
    uVar42 = 0;
    uVar41 = 0;
    pCVar9 = cocos2d::CCCallFuncND::actionWithTarget(pCVar19,FUN_0043d580,pCStack_94);
    pCVar32 = cocos2d::CCSpawn::actions(pCVar32,uVar30,pCVar9,uVar41,uVar42);
    pCVar31 = cocos2d::CCDelayTime::actionWithDuration(param_4);
    pCVar32 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar31,pCVar32);
    cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
    return;
  case 0x13:
  case 0x14:
    FUN_004496a0();
    iVar29 = FUN_00443710();
    if (iVar29 == 0) {
      iVar29 = *(int *)((int)param_1 + 0x1c);
      if (*(int *)(iVar29 + 0xbc + param_2 * 4) != 0) {
        uStack_88._0_4_ = *(CCAnimation **)(iVar29 + 0xf8);
        if (iVar29 == 0) {
          local_90 = (CCNode *)0x0;
        }
        else {
          local_90 = *(CCNode **)(iVar29 + 0x28);
        }
        apCStack_80[0] = (CCFiniteTimeAction *)((float)pCStack_78 * (float)_DAT_0052c658);
        cocos2d::CCRotateBy::actionWithDuration(_DAT_0052c1cc,(float)apCStack_80[0]);
        uVar40 = 5;
        pCVar10 = (CCPoint *)cocos2d::CCPoint::CCPoint(aCStack_30,0.0,_DAT_0052c654);
        pCVar17 = cocos2d::CCMoveBy::actionWithDuration(_DAT_0052c650,pCVar10);
        pCVar10 = (CCPoint *)cocos2d::CCPoint::CCPoint(aCStack_20,0.0,_DAT_0052c490);
        pCVar20 = cocos2d::CCMoveBy::actionWithDuration(_DAT_0052c650,pCVar10);
        pCVar3 = cocos2d::CCSequence::actionOneTwo
                           ((CCFiniteTimeAction *)pCVar20,(CCFiniteTimeAction *)pCVar17);
        pCVar21 = cocos2d::CCRepeat::actionWithAction((CCFiniteTimeAction *)pCVar3,uVar40);
        pCVar15 = cocos2d::CCAnimate::actionWithDuration
                            ((float)_DAT_00519e90,(CCAnimation *)uStack_88,false);
        pCVar13 = cocos2d::CCSpawn::actionOneTwo
                            ((CCFiniteTimeAction *)pCVar15,(CCFiniteTimeAction *)pCVar21);
        pCVar31 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f070);
        pCVar26 = (CCAction *)cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar31,pCVar13);
        goto LAB_0044a8bb;
      }
    }
    else {
      iVar29 = (**(code **)(**(int **)((int)param_1 + 0x44) + 0x38))(auStack_40);
      pCStack_8c = *(CCAnimation **)(iVar29 + 4);
      apCStack_80[0] = (CCFiniteTimeAction *)FUN_004497f0(_DAT_00519e90);
      pCVar32 = (CCFiniteTimeAction *)
                FUN_00497870(param_2,0,0,_DAT_0052c158,0xffffffff,0,_DAT_00519e40);
      if (*(int *)((int)param_1 + 0x1c) == 0) {
        local_90 = (CCNode *)0x0;
      }
      else {
        local_90 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      uVar30 = FUN_004979a0(0x14,1,_DAT_00519e40,0);
      pCVar13 = cocos2d::CCSpawn::actionOneTwo(apCStack_80[0],pCVar32);
      pCVar31 = cocos2d::CCDelayTime::actionWithDuration(param_4);
      pCVar26 = (CCAction *)
                cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar31,pCVar13,uVar30);
LAB_0044a8bb:
      cocos2d::CCNode::runAction(local_90,pCVar26);
    }
    cVar1 = (**(code **)(*(int *)((int)param_1 + 0x18) + 0x18))();
    if (cVar1 == '\0') {
      return;
    }
    cVar1 = FUN_0044eae0();
    if (cVar1 == '\0') {
      return;
    }
    iVar29 = *(int *)((int)param_1 + 0x1c);
    iVar23 = *(int *)(iVar29 + 0x5c);
    if (iVar23 != 0) {
      FUN_0043d920(iVar23,1,param_4,1,0);
    }
    iVar29 = *(int *)(iVar29 + 0x70);
    goto LAB_0044ad76;
  case 0x15:
    FUN_004496a0();
    iVar29 = FUN_00443710();
    if (iVar29 == 0) {
LAB_0044a98d:
      if (*(int *)((int)param_1 + 0x1c) == 0) {
        pCVar34 = (CCNode *)0x0;
      }
      else {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      pCVar13 = (CCSpawn *)cocos2d::CCFadeOut::actionWithDuration(_DAT_0051f190);
    }
    else {
      iVar29 = FUN_00443710();
      if ((((*(int **)(iVar29 + 0x54) == (int *)0x0) ||
           (iVar29 = **(int **)(iVar29 + 0x54), iVar29 < 0)) ||
          (DAT_0059f484 - DAT_0059f480 >> 2 <= iVar29)) ||
         (*(int *)(DAT_0059f480 + iVar29 * 4) == 0)) goto LAB_0044a98d;
      if (*(int *)((int)param_1 + 0x1c) == 0) {
        pCVar34 = (CCNode *)0x0;
      }
      else {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      pCVar22 = cocos2d::CCFadeOut::actionWithDuration(_DAT_0051f190);
      pCVar32 = (CCFiniteTimeAction *)FUN_004979a0(0x15,0,0);
      pCVar13 = cocos2d::CCSpawn::actionOneTwo(pCVar32,(CCFiniteTimeAction *)pCVar22);
    }
    pCVar31 = cocos2d::CCDelayTime::actionWithDuration(param_4);
    pCVar3 = cocos2d::CCSequence::actionOneTwo
                       ((CCFiniteTimeAction *)pCVar31,(CCFiniteTimeAction *)pCVar13);
    cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar3);
    cVar1 = (**(code **)(*(int *)((int)param_1 + 0x18) + 0x18))();
    if (cVar1 != '\0') {
      piVar2 = *(int **)(*(int *)((int)param_1 + 0x1c) + 0x2c);
      if (piVar2 != (int *)0x0) {
        (**(code **)(*piVar2 + 0x78))(0);
      }
      FUN_0043ffb0();
      iVar29 = 0;
      do {
        if (iVar29 != -1) {
          FUN_0043f500(param_4);
        }
        iVar29 = iVar29 + 1;
      } while (iVar29 < 0x1b);
      return;
    }
    break;
  case 0x16:
  case 0x30:
  case 0x31:
    if (*(int *)((int)param_1 + 0x1c) == 0) {
      piVar2 = (int *)0x0;
    }
    else {
      piVar2 = *(int **)(*(int *)((int)param_1 + 0x1c) + 0x28);
    }
    (**(code **)(*piVar2 + 0x44))();
    FUN_004496a0();
    pCVar9 = cocos2d::CCCallFuncND::actionWithTarget
                       (*(CCObject **)((int)param_1 + 0x20),
                        (_func_void_CCNode_ptr_void_ptr *)&LAB_004367f0,param_1);
    apCStack_80[0] = (CCFiniteTimeAction *)pCVar9;
    iVar29 = FUN_00443710();
    if (iVar29 != 0) {
      pCVar34 = (CCNode *)0x0;
      if (*(int *)((int)param_1 + 0x1c) != 0) {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      uVar42 = 0;
      uVar41 = 0;
      fVar36 = _DAT_00519e40;
      pCVar39 = pCStack_6c;
      pCVar31 = pCStack_74;
      pCVar32 = apCStack_80[0];
      uVar30 = FUN_00449220(0,1);
      uVar30 = FUN_00497870(param_2,0,0,_DAT_0052c158,uVar30,uVar41,fVar36,pCVar39,pCVar31,pCVar32,
                            uVar42);
      pCVar5 = apCStack_60[0];
      pCVar4 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c1c8,1.0);
      pCVar32 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar4,pCVar5,uVar30);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
      return;
    }
    iVar23 = FUN_00449220(0,1);
    iVar29 = *(int *)((int)param_1 + 0x1c);
    pCVar39 = *(CCAnimation **)(iVar29 + 0xbc + param_2 * 4);
    if (iVar29 == 0) {
      pCVar34 = (CCNode *)0x0;
    }
    else {
      pCVar34 = *(CCNode **)(iVar29 + 0x28);
    }
    uVar30 = 0;
    pCVar31 = pCStack_74;
    pCVar15 = cocos2d::CCAnimate::actionWithDuration
                        ((float)_DAT_00519e90,*(CCAnimation **)(iVar29 + 0xbc + iVar23 * 4),false);
    pCVar24 = cocos2d::CCAnimate::actionWithDuration
                        ((float)s_333_Civ_Dwarf_Effects_ArmorBuste_0051d360._0_4_,pCVar39,false);
    pCVar25 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0051f070);
    pCVar4 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c1c8,1.0);
    pCVar32 = cocos2d::CCSequence::actions
                        ((CCFiniteTimeAction *)pCVar4,pCVar25,pCVar24,pCVar15,pCVar31,pCVar9,uVar30)
    ;
    cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
    return;
  case 0x18:
    if (*(int *)((int)param_1 + 0x1c) == 0) {
      piVar2 = (int *)0x0;
    }
    else {
      piVar2 = *(int **)(*(int *)((int)param_1 + 0x1c) + 0x28);
    }
    (**(code **)(*piVar2 + 0x44))();
    FUN_004496a0();
    iVar23 = FUN_00443710();
    iVar29 = *(int *)((int)param_1 + 0x1c);
    if (iVar23 == 0) {
      apCStack_80[0] = *(CCFiniteTimeAction **)(iVar29 + 0xf8);
      if (*(int *)((int)param_1 + 0x1c) == 0) {
        pCVar34 = (CCNode *)0x0;
      }
      else {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      cocos2d::CCAnimate::actionWithDuration
                ((float)_DAT_00519e90,*(CCAnimation **)(iVar29 + 0x11c),false);
      uVar40 = 1;
      fVar36 = _DAT_0052c324;
      pCVar10 = (CCPoint *)cocos2d::CCPoint::CCPoint(aCStack_10,0.0,0.0);
      pCVar27 = cocos2d::CCJumpBy::actionWithDuration(_DAT_0051f190,pCVar10,fVar36,uVar40);
      pCVar28 = cocos2d::CCRotateBy::actionWithDuration(_DAT_00519e50,_DAT_0052c5d8);
      pCVar13 = cocos2d::CCSpawn::actionOneTwo
                          ((CCFiniteTimeAction *)pCVar28,(CCFiniteTimeAction *)pCVar27);
      pCVar15 = cocos2d::CCAnimate::actionWithDuration
                          ((float)_DAT_00519e90,(CCAnimation *)apCStack_80[0],false);
      pCVar31 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0052c250);
      pCVar26 = (CCAction *)
                cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar31,pCVar15,pCVar13);
    }
    else {
      pCVar34 = (CCNode *)0x0;
      if (iVar29 != 0) {
        pCVar34 = *(CCNode **)(iVar29 + 0x28);
      }
      uVar42 = 0;
      uVar41 = 0;
      fVar36 = _DAT_00519e40;
      uVar30 = FUN_00449220(0,1);
      uVar30 = FUN_00497870(0x18,0,0,_DAT_0052c158,uVar30,uVar41,fVar36,uVar42);
      pCVar31 = cocos2d::CCDelayTime::actionWithDuration(param_4);
      pCVar26 = (CCAction *)cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar31,uVar30);
    }
    cocos2d::CCNode::runAction(pCVar34,pCVar26);
    cVar1 = (**(code **)(*(int *)((int)param_1 + 0x18) + 0x18))();
    if (cVar1 == '\0') {
      return;
    }
    iVar29 = *(int *)((int)param_1 + 0x1c);
    piVar2 = *(int **)(iVar29 + 0x2c);
    if (piVar2 != (int *)0x0) {
      (**(code **)(*piVar2 + 0x78))(1);
    }
    iVar29 = *(int *)(iVar29 + 0x44);
LAB_0044ad76:
    if (iVar29 != 0) {
      FUN_0043d920(iVar29,1,param_4,1,0);
      return;
    }
    break;
  case 0x1f:
  case 0x20:
  case 0x21:
    FUN_004496a0();
    iVar29 = FUN_00443710();
    if (iVar29 != 0) {
      pCVar9 = cocos2d::CCCallFuncND::actionWithTarget
                         (*(CCObject **)((int)param_1 + 0x20),FUN_00459180,param_1);
      pCVar34 = (CCNode *)0x0;
      if (*(int *)((int)param_1 + 0x1c) != 0) {
        pCVar34 = *(CCNode **)(*(int *)((int)param_1 + 0x1c) + 0x28);
      }
      uVar42 = 0;
      uVar41 = 0;
      fVar36 = _DAT_00519e40;
      uVar30 = FUN_00449220(0,1);
      uVar30 = FUN_00497870(param_2,0,0,_DAT_0052c158,uVar30,uVar41,fVar36,pCVar9,uVar42);
      pCVar31 = cocos2d::CCDelayTime::actionWithDuration(param_4);
      pCVar32 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar31,uVar30);
      cocos2d::CCNode::runAction(pCVar34,(CCAction *)pCVar32);
      return;
    }
  }
  return;
}



// ================= 0043e260 FUN_0043e260 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_0043e260(int *param_1,int *param_2,int *param_3)

{
  char cVar1;
  uint uVar2;
  int iVar3;
  int iVar4;
  undefined4 uVar5;
  int *piVar6;
  int iVar7;
  char ****ppppcVar8;
  float *pfVar9;
  CCSprite *pCVar10;
  undefined1 extraout_var_00;
  undefined1 extraout_var_01;
  undefined1 extraout_var_02;
  undefined1 uVar11;
  undefined2 extraout_var;
  code *pcVar12;
  int unaff_EBX;
  char unaff_SI;
  uint *unaff_FS_OFFSET;
  bool bVar13;
  float10 fVar14;
  float fVar15;
  undefined4 uVar16;
  float *local_74;
  undefined8 local_70;
  undefined8 local_68;
  undefined8 local_60;
  undefined8 local_58;
  undefined8 uStack_50;
  CCPoint aCStack_48 [16];
  char ***local_38 [4];
  int local_28;
  uint local_24;
  uint local_1c;
  uint local_14;
  undefined1 *puStack_10;
  undefined4 local_c;
  
  local_c = 0xffffffff;
  puStack_10 = &LAB_00503280;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)&local_74;
  uVar2 = DAT_00590580 ^ (uint)&stack0xffffff80;
  *unaff_FS_OFFSET = (uint)&local_14;
  iVar7 = param_1[1];
  local_68 = (double)CONCAT44(local_68._4_4_,param_1);
  uStack_50 = (double)CONCAT44(param_2,(undefined4)uStack_50);
  if (iVar7 == 0) goto LAB_0043ee7d;
  param_1[2] = *param_2;
  param_1[3] = param_2[1];
  param_1[4] = *param_3;
  param_1[5] = param_3[1];
  local_70 = (double)CONCAT44(local_70._4_4_,iVar7 + -0x18);
  iVar3 = FUN_0043a940(*(undefined4 *)(iVar7 + 0x10));
  local_68 = (double)CONCAT44(iVar3,(int)local_68);
  if (iVar3 != 0) {
    local_74 = (float *)CONCAT31(local_74._1_3_,*(int *)(iVar7 + 0x14) == 1);
    iVar4 = FUN_004199b0(*(undefined4 *)(*(int *)(iVar7 + 8) + 0x20),
                         *(undefined4 *)(*(int *)(iVar7 + 8) + 0x24));
    if (((((iVar4 == 0) || (iVar7 = *(int *)(iVar7 + 0x14), iVar7 < 0)) ||
         (*(int *)(iVar4 + 0x3c) - *(int *)(iVar4 + 0x38) >> 2 <= iVar7)) ||
        (*(int *)(*(int *)(iVar4 + 0x38) + iVar7 * 4) == 0)) &&
       ((*(byte *)(DAT_0059edbc[0x46] + 0xa84) & 0x10) == 0)) goto LAB_0043ee7d;
    iVar7 = *(int *)(iVar3 + 0x124);
    if ((*(int *)(iVar3 + 0x128) < 0) && (*(int *)(iVar3 + 0x118) != 0)) {
      uVar5 = FUN_0049be60(uVar2);
      *(undefined4 *)(iVar3 + 0x128) = uVar5;
    }
    iVar4 = *(int *)(iVar3 + 0x128);
    if (((iVar4 < 0) || (DAT_0059f40c - DAT_0059f408 >> 2 <= iVar4)) ||
       (*(int *)(DAT_0059f408 + iVar4 * 4) == 0)) {
      if ((iVar7 == 0) || (*(int *)(iVar7 + 0x14) == 0)) {
        local_24 = 0xf;
        local_28 = 0;
        local_38[0] = (char ***)((uint)local_38[0] & 0xffffff00);
        local_c = 4;
        if (((char)local_74 == '\0') || (iVar7 = iVar3 + 0x98, *(int *)(iVar3 + 0xa8) == 0)) {
          iVar7 = iVar3 + 0x7c;
        }
        FUN_004022f0(iVar7,0,0xffffffff);
        if (local_28 == 0) {
          pCVar10 = operator_new(0x1d4);
          local_70 = (double)CONCAT44(pCVar10,(int *)local_70);
          local_c._0_1_ = 5;
          if (pCVar10 == (CCSprite *)0x0) {
            pCVar10 = (CCSprite *)0x0;
          }
          else {
            cocos2d::CCSprite::CCSprite(pCVar10);
            *(undefined ***)pCVar10 = &PTR_copyWithZone_0051f264;
          }
          local_c = CONCAT31(local_c._1_3_,4);
          (**(code **)(*(int *)pCVar10 + 0x110))();
          cocos2d::CCObject::autorelease((CCObject *)pCVar10);
          param_1[10] = (int)pCVar10;
        }
        else {
          ppppcVar8 = (char ****)local_38[0];
          if (local_24 < 0x10) {
            ppppcVar8 = local_38;
          }
          pCVar10 = cocos2d::CCSprite::spriteWithFile((char *)ppppcVar8);
          param_1[10] = (int)pCVar10;
        }
        if ((char)local_74 == '\0') {
          pcVar12 = *(code **)(*(int *)param_1[10] + 0x80);
          iVar3 = iVar3 + 500;
        }
        else {
          iVar7 = *(int *)param_1[10];
          fVar15 = 1.0 - *(float *)(iVar3 + 500);
          local_70 = (double)CONCAT44(fVar15,(int *)local_70);
          uVar5 = cocos2d::CCPoint::CCPoint((CCPoint *)&local_60,fVar15,*(float *)(iVar3 + 0x1f8));
          (**(code **)(iVar7 + 0x80))(uVar5);
          pcVar12 = *(code **)(*(int *)param_1[10] + 0x3c);
          iVar3 = 1;
        }
        (*pcVar12)(iVar3);
        if (DAT_0059edbc != (int *)0x0) {
          (**(code **)(*DAT_0059edbc + 0xec))(param_1[10],1);
        }
        local_14 = 0xffffffff;
        FUN_00402850();
      }
      else {
        FUN_004407f0(param_1,iVar7,local_74);
        if ((char)local_74 == '\0') {
          (**(code **)(*(int *)param_1[10] + 0x80))(iVar3 + 500);
        }
        else {
          iVar7 = *(int *)param_1[10];
          fVar15 = 1.0 - *(float *)(iVar3 + 500);
          local_70 = (double)CONCAT44(fVar15,(int *)local_70);
          uVar5 = cocos2d::CCPoint::CCPoint((CCPoint *)&local_60,fVar15,*(float *)(iVar3 + 0x1f8));
          (**(code **)(iVar7 + 0x80))(uVar5);
          (**(code **)(*(int *)param_1[10] + 0x3c))(1);
        }
      }
    }
    else {
      iVar4 = (int)(int *)local_70;
      FUN_00450d90();
      iVar7 = *(int *)(iVar4 + 100);
      uVar5 = *(undefined4 *)(iVar3 + 0x128);
      if (iVar7 < 1) {
        cVar1 = FUN_0044fe60();
        uVar11 = extraout_var_01;
        if (cVar1 != '\0') goto LAB_0043e3ca;
      }
      else if (iVar7 + -1 < 0) {
        uVar5 = 0xffffffff;
        uVar11 = extraout_var_00;
      }
      else {
LAB_0043e3ca:
        uVar5 = FUN_00490e40();
        uVar11 = extraout_var_02;
      }
      piVar6 = (int *)FUN_0049a710(uVar5,CONCAT13(uVar11,(int3)((ulonglong)local_70 >> 0x20)));
      if (piVar6 == (int *)0x0) goto LAB_0043ee7d;
      local_58 = 1.0 - _DAT_0052c180;
      fVar14 = (float10)FUN_004a5900();
      fVar15 = (float)(fVar14 * (float10)local_58 + (float10)_DAT_0052c180);
      local_70 = (double)CONCAT44(fVar15,(int *)local_70);
      uVar16 = 1;
      uVar5 = _DAT_00519e40;
      FUN_00449220(0,0);
      FUN_00499410(fVar15,uVar16,uVar5);
      iVar7 = (int)local_68;
      *(int **)((int)local_68 + 0x28) = piVar6;
      if ((char)local_74 != '\0') {
        (**(code **)(*piVar6 + 0x3c))(1);
      }
      (**(code **)(*DAT_0059edbc + 0xf0))(*(undefined4 *)(iVar7 + 0x28));
      (**(code **)(**(int **)(iVar7 + 0x28) + 0x80))((int)local_68 + 500);
      bVar13 = *(int *)(iVar4 + 0x2c) != 0;
      if (bVar13) {
        FUN_00402aa0("Player2");
      }
      else {
        FUN_00402aa0("Player1");
      }
      local_14 = (uint)bVar13;
      uVar5 = FUN_0049c410();
      FUN_0049a830(uVar5);
      local_14 = 0xffffffff;
      FUN_00402850();
      FUN_0044dfb0();
      uVar5 = FUN_004f30a0();
      FUN_0049acf0(piVar6,uVar5);
      FUN_00402aa0(&DAT_0051ecfc);
      local_14 = 2;
      iVar7 = FUN_004a9e30();
      iVar3 = *(int *)(iVar7 + 4);
      iVar7 = FUN_0044eab0();
      iVar7 = *(int *)(iVar7 + 0x10);
      local_14 = 0xffffffff;
      FUN_00402850();
      if (((iVar3 == iVar7) && (*(uint *)(unaff_EBX + 0x2c) < 2)) &&
         (*(char *)(*(uint *)(unaff_EBX + 0x2c) + 0x2d8 + (int)DAT_0059edbc) != '\0')) {
        FUN_00402aa0("tf2vanity");
        local_14 = 3;
        uVar5 = FUN_0049c410();
        FUN_0049a830(uVar5);
        local_14 = 0xffffffff;
        FUN_00402850();
      }
      param_1 = (int *)local_70;
    }
    iVar7 = *(int *)(local_70._4_4_ + 8);
    if (iVar7 == 0) {
      local_74 = operator_new(0x120);
      local_14 = 6;
      if (local_74 == (float *)0x0) {
        iVar7 = 0;
      }
      else {
        iVar7 = FUN_00486770();
      }
      local_14 = 0xffffffff;
      param_1[0x2e] = iVar7;
      if (iVar7 != 0) {
        iVar7 = (unaff_SI != '\0') + 2;
        cocos2d::CCPoint::CCPoint((CCPoint *)&local_68,_DAT_0051f190,_DAT_0051f190);
        param_1 = (int *)local_70;
        FUN_004868a0(iVar7);
        iVar7 = *(int *)param_1[0x2e];
        iVar3 = (**(code **)(*(int *)param_1[10] + 0x88))();
        local_60 = (double)*(float *)(iVar3 + 4);
        pfVar9 = (float *)(**(code **)(*(int *)param_1[10] + 0x88))();
        piVar6 = (int *)param_1[10];
        uStack_50 = (double)*pfVar9;
        local_74 = (float *)(**(code **)(*piVar6 + 0x7c))();
        iVar3 = (**(code **)(*piVar6 + 0x7c))();
        uVar5 = cocos2d::CCPoint::CCPoint
                          ((CCPoint *)&local_68,*local_74 * (float)uStack_50,
                           *(float *)(iVar3 + 4) * (float)local_60 + (float)_DAT_0052c420);
        (**(code **)(iVar7 + 0x48))(uVar5);
        (**(code **)(*(int *)param_1[10] + 0xec))(param_1[0x2e],1000);
        if (param_1[0x2e] != 0) {
          FUN_0043f690(0);
          cocos2d::CCNode::stopAllActions((CCNode *)param_1[0x2e]);
          (**(code **)(*(int *)(param_1[0x2e] + 0x104) + 0xc))(0);
          (**(code **)(*(int *)param_1[0x2e] + 0x78))(0);
        }
      }
      pCVar10 = cocos2d::CCSprite::spriteWithSpriteFrame((CCSpriteFrame *)DAT_0059edbc[0x80]);
      param_1[0xc] = (int)pCVar10;
      if (pCVar10 != (CCSprite *)0x0) {
        cocos2d::CCPoint::CCPoint((CCPoint *)&local_60,0.0,_DAT_0052c21c);
        iVar7 = *(int *)param_1[0xc];
        iVar3 = (**(code **)(*(int *)param_1[10] + 0x88))();
        uStack_50 = (double)*(float *)(iVar3 + 4);
        pfVar9 = (float *)(**(code **)(*(int *)param_1[10] + 0x88))();
        piVar6 = (int *)param_1[10];
        local_68 = (double)*pfVar9;
        local_74 = (float *)(**(code **)(*piVar6 + 0x7c))();
        iVar3 = (**(code **)(*piVar6 + 0x7c))();
        uVar5 = cocos2d::CCPoint::CCPoint
                          (aCStack_48,*local_74 * (float)local_68 + (float)local_60,
                           *(float *)(iVar3 + 4) * (float)uStack_50 + local_60._4_4_);
        (**(code **)(iVar7 + 0x48))(uVar5);
        cocos2d::CCObject::retain((CCObject *)param_1[0xc]);
        (**(code **)(*(int *)(param_1[0xc] + 0x108) + 0xc))(0);
        (**(code **)(*(int *)param_1[0xc] + 0x78))(0);
        (**(code **)(*(int *)param_1[10] + 0xec))(param_1[0xc],1000);
      }
      FUN_0043f740(*(undefined4 *)(unaff_EBX + 0x54));
      iVar7 = FUN_0043a940(*(undefined4 *)(unaff_EBX + 0x28));
      if ((*(byte *)(iVar7 + 0x199) & 4) != 0) {
        FUN_00402aa0("Effects/CrystalDebuffFront01");
        local_14 = 7;
        uVar5 = FUN_0049be60(DAT_00519e96,CONCAT12(DAT_00519e96,DAT_00519e94));
        iVar7 = FUN_0049a710(uVar5);
        param_1[0x2b] = iVar7;
        local_14 = 0xffffffff;
        FUN_00402850();
        (**(code **)(*(int *)param_1[10] + 0xec))(param_1[0x2b],10);
        iVar7 = *(int *)param_1[0x2b];
        pfVar9 = (float *)(**(code **)(*(int *)param_1[10] + 0x88))();
        local_70 = (double)*pfVar9;
        pfVar9 = (float *)(**(code **)(*(int *)param_1[10] + 0x7c))();
        uVar5 = cocos2d::CCPoint::CCPoint((CCPoint *)&uStack_50,*pfVar9 * (float)local_70,0.0);
        (**(code **)(iVar7 + 0x48))(uVar5);
        cocos2d::CCObject::retain((CCObject *)param_1[0x2b]);
        (**(code **)(*(int *)param_1[0x2b] + 0x78))(0);
        FUN_00402aa0("Effects/CrystalDebuff01");
        local_24 = 8;
        uVar5 = FUN_0049be60(CONCAT22(extraout_var,DAT_00519e94),CONCAT12(DAT_00519e96,DAT_00519e94)
                            );
        iVar7 = FUN_0049a710(uVar5);
        param_1[0x2c] = iVar7;
        local_24 = 0xffffffff;
        FUN_00402850();
        (**(code **)(*(int *)param_1[10] + 0xec))(param_1[0x2c],0xfffffff6);
        iVar7 = *(int *)param_1[0x2c];
        pfVar9 = (float *)(**(code **)(*(int *)param_1[10] + 0x88))();
        fVar15 = *pfVar9;
        pfVar9 = (float *)(**(code **)(*(int *)param_1[10] + 0x7c))();
        uVar5 = cocos2d::CCPoint::CCPoint((CCPoint *)&local_60,*pfVar9 * fVar15,0.0);
        (**(code **)(iVar7 + 0x48))(uVar5);
        cocos2d::CCObject::retain((CCObject *)param_1[0x2c]);
        (**(code **)(*(int *)param_1[0x2c] + 0x78))(0);
        if ((*(int *)(unaff_EBX + 0x30) == 10) || (*(int *)(unaff_EBX + 0x30) == 9)) {
          cVar1 = '\0';
        }
        else {
          cVar1 = '\x01';
        }
        FUN_0043f850(cVar1 - 1U & 3,0,0);
      }
      (**(code **)(*param_1 + 0x14))();
      FUN_0043f000(*(undefined4 *)(unaff_EBX + 0x30));
      if (((*(int *)(unaff_EBX + 0x30) != 10) && (*(int *)(unaff_EBX + 0x30) != 9)) &&
         (*(int *)(unaff_EBX + 0x44) == DAT_0059edb8[0x27])) {
        local_60 = *(double *)(unaff_EBX + 0x48);
        FUN_0043f5c0(1,0,0);
        param_1 = (int *)local_70;
      }
      iVar7 = FUN_0043a940(*(undefined4 *)(unaff_EBX + 0x28));
      if (((*(int *)(unaff_EBX + 0x30) != 10) && (*(int *)(unaff_EBX + 0x30) != 9)) &&
         ((*(int *)(unaff_EBX + 0x44) == DAT_0059edb8[0x27] &&
          ((*(int *)(iVar7 + 0x1fc) != 0 && (*(int *)(*(int *)(iVar7 + 0x1fc) + 0x18) != -1)))))) {
        FUN_0043f420(1,0,1,1);
      }
      if (*(int *)(unaff_EBX + 0x6c) != -1) {
        FUN_00440220(*(int *)(unaff_EBX + 0x6c),0);
        param_1 = (int *)local_70;
      }
      iVar7 = FUN_0044f650(unaff_EBX);
      if ((0 < iVar7) &&
         (iVar7 <= *(int *)(local_70._4_4_ + 700) - *(int *)(local_70._4_4_ + 0x2b8) >> 2)) {
        if (iVar7 + -1 < 0) {
          FUN_00443750();
          FUN_00498e30();
        }
        else {
          FUN_00490e40();
          FUN_00443750();
          FUN_00498e30();
        }
      }
    }
    else if (((iVar7 == 2) || (iVar7 == 1)) || (iVar7 == 3)) {
      (**(code **)(*param_1 + 0x14))();
    }
    (**(code **)(*(int *)param_1[10] + 0x48))(local_58._4_4_);
    if (param_1[1] == 0) {
      iVar7 = 0;
    }
    else {
      iVar7 = param_1[1] + -0x18;
    }
    piVar6 = *(int **)(iVar7 + 0x50);
    if (piVar6 != (int *)0x0) {
      iVar3 = 0;
      iVar7 = (**(code **)(*piVar6 + 0x48))();
      if (0 < iVar7) {
        do {
          iVar7 = (**(code **)(*piVar6 + 0x4c))(iVar3);
          if (iVar7 != 0) {
            FUN_0043fae0(param_1,0);
          }
          iVar3 = iVar3 + 1;
          iVar7 = (**(code **)(*piVar6 + 0x48))();
        } while (iVar3 < iVar7);
      }
    }
    if (*(int *)((int)(int *)local_70 + 0x44) == DAT_0059edb8[0x27]) {
LAB_0043ee14:
      iVar7 = FUN_0043a940(*(undefined4 *)((int)(int *)local_70 + 0x28));
      if ((*(byte *)(iVar7 + 0x199) & 4) == 0) {
        param_1[7] = 0;
      }
      else {
        param_1[7] = 2;
      }
      FUN_004afb30();
      FUN_004aff20(param_1 + 6);
    }
    else {
      iVar7 = *(int *)((int)(int *)local_70 + 0x2c);
      if ((((iVar7 < 0) && (iVar7 = DAT_0059edb8[10], iVar7 < 0)) ||
          (DAT_0059edb8[0xd] - DAT_0059edb8[0xc] >> 2 <= iVar7)) ||
         (uVar2 = *(uint *)(DAT_0059edb8[0xc] + iVar7 * 4), uVar2 == 0)) {
        iVar7 = 0;
      }
      else {
        iVar7 = *(int *)(((DAT_0059edb8[0xd] - DAT_0059edb8[0xc] >> 2 <= iVar7) - 1 & uVar2) + 0x1c)
        ;
      }
      if (*(int *)((int)(int *)local_70 + 0x44) == iVar7) goto LAB_0043ee14;
    }
    cocos2d::CCObject::retain((CCObject *)param_1[10]);
    cVar1 = FUN_004433d0();
    if (cVar1 != '\0') {
      (**(code **)(*DAT_0059edb8 + 0x1c))((int *)local_70);
    }
  }
  (**(code **)(*(int *)((int)(int *)local_70 + 0x18) + 0x28))();
LAB_0043ee7d:
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)&local_74);
  return;
}



// ================= 00443e00 FUN_00443e00 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

char FUN_00443e00(int param_1,undefined4 param_2)

{
  int iVar1;
  int *piVar2;
  int iVar3;
  char cVar4;
  CCDirector *this;
  int iVar5;
  int *piVar6;
  undefined4 uVar7;
  undefined4 uVar8;
  undefined4 uVar9;
  CCPoint *pCVar10;
  undefined4 uVar11;
  undefined1 auStack_1c [4];
  CCPoint local_18 [20];
  
  pCVar10 = local_18;
  uVar7 = param_2;
  this = cocos2d::CCDirector::sharedDirector();
  cocos2d::CCDirector::convertToScene(this,pCVar10);
  iVar5 = *(int *)(param_1 + 0x20);
  iVar1 = *(int *)(iVar5 + 0x28);
  if ((((-1 < iVar1) && (iVar1 < *(int *)(iVar5 + 0x34) - *(int *)(iVar5 + 0x30) >> 2)) &&
      (iVar1 = *(int *)(*(int *)(iVar5 + 0x30) + iVar1 * 4), iVar1 != 0)) &&
     (piVar2 = *(int **)(iVar1 + 0x1c), piVar2 != (int *)0x0)) {
    if (*(int **)(iVar5 + 0x9c) != (int *)0x0) {
      (**(code **)(**(int **)(iVar5 + 0x9c) + 0xbc))(*(undefined4 *)(param_1 + 0x24),uVar7);
    }
    if (DAT_005a09e7 == '\0') {
      piVar6 = *(int **)(*(int *)(param_1 + 0x20) + 0x98);
    }
    else {
      iVar5 = *(int *)(param_1 + 0x20);
      iVar3 = *(int *)(iVar5 + 0x28);
      piVar6 = piRam0000003c;
      if ((-1 < iVar3) && (iVar3 < *(int *)(iVar5 + 0x34) - *(int *)(iVar5 + 0x30) >> 2)) {
        piVar6 = *(int **)(*(int *)(*(int *)(iVar5 + 0x30) + iVar3 * 4) + 0x3c);
      }
    }
    if ((piVar6 != (int *)0x0) && (iVar5 = (**(code **)(*piVar6 + 8))(), iVar5 != 0)) {
      (**(code **)(*piVar6 + 8))();
      FUN_00499410(0,1,_DAT_00519e40);
    }
    *(undefined1 *)(param_1 + 0x34) = 0;
    if (*(int *)(param_1 + 0x74) != 0) {
      FUN_0045bf70();
      *(undefined4 *)(param_1 + 0x74) = 0;
    }
    if (*(int *)(*(int *)(param_1 + 0x20) + 0x9c) != 0) {
      iVar5 = FUN_00443710();
      if (iVar5 != 0) {
        if ((*(int *)(param_1 + 0x30) == 10) || (*(int *)(param_1 + 0x30) == 9)) {
          uVar7 = 0x14;
        }
        else {
          uVar7 = 0;
        }
        uVar9 = 1;
        uVar8 = 0;
        uVar11 = _DAT_00519e40;
        FUN_00449220(uVar7,0);
        FUN_00499410(uVar8,uVar9,uVar11);
      }
      if (DAT_005a09e7 == '\0') {
        piVar6 = *(int **)(*(int *)(param_1 + 0x20) + 0x98);
      }
      else {
        piVar6 = *(int **)(iVar1 + 0x3c);
      }
      if ((piVar6 == (int *)0x0) ||
         (cVar4 = (**(code **)(*piVar6 + 0x30))(auStack_1c), cVar4 == '\0')) {
        (**(code **)(*piVar2 + 0x30))(auStack_1c);
      }
      FUN_00444540(param_1,param_2);
      cVar4 = FUN_00457590(*(undefined4 *)(param_1 + 0x20));
      if (((cVar4 == '\0') && (DAT_0059edbc != 0)) && (*(int *)(DAT_0059edbc + 0x2c8) != 0)) {
        FUN_0049f9a0();
      }
      return cVar4;
    }
  }
  return '\0';
}



// ================= 00443c60 FUN_00443c60 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall FUN_00443c60(int param_1)

{
  CCNode *this;
  int iVar1;
  CCScaleTo *pCVar2;
  int iVar3;
  int *piVar4;
  undefined4 uVar5;
  undefined4 uVar6;
  undefined4 uVar7;
  undefined4 uVar8;
  
  if (*(int *)(param_1 + 8) != 0) {
    *(undefined1 *)(*(int *)(param_1 + 8) + 0x18d) = 0;
    if ((*(int *)(param_1 + 8) != 0) &&
       (this = *(CCNode **)(*(int *)(param_1 + 8) + 0x28), this != (CCNode *)0x0)) {
      pCVar2 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c538,1.0);
      cocos2d::CCNode::runAction(this,(CCAction *)pCVar2);
    }
    piVar4 = *(int **)(*(int *)(param_1 + 0xc) + 0x9c);
    if (piVar4 != (int *)0x0) {
      (**(code **)(*piVar4 + 0xbc))(*(undefined4 *)(param_1 + 0x10));
    }
    if (DAT_005a09e7 == '\0') {
      piVar4 = *(int **)(*(int *)(param_1 + 0xc) + 0x98);
    }
    else {
      iVar3 = *(int *)(param_1 + 0xc);
      iVar1 = *(int *)(iVar3 + 0x28);
      piVar4 = piRam0000003c;
      if ((-1 < iVar1) && (iVar1 < *(int *)(iVar3 + 0x34) - *(int *)(iVar3 + 0x30) >> 2)) {
        piVar4 = *(int **)(*(int *)(*(int *)(iVar3 + 0x30) + iVar1 * 4) + 0x3c);
      }
    }
    if ((piVar4 != (int *)0x0) && (iVar3 = (**(code **)(*piVar4 + 8))(), iVar3 != 0)) {
      (**(code **)(*piVar4 + 8))();
      FUN_00499410(0,1,_DAT_00519e40);
    }
    *(undefined1 *)(param_1 + 0x20) = 0;
    if (*(int *)(param_1 + 0x60) != 0) {
      FUN_0045bf70();
      *(undefined4 *)(param_1 + 0x60) = 0;
    }
    iVar3 = FUN_0043a940(*(undefined4 *)(param_1 + 0x14));
    if ((((iVar3 != 0) && (iVar3 = *(int *)(iVar3 + 0x128), -1 < iVar3)) &&
        (iVar3 < DAT_0059f40c - DAT_0059f408 >> 2)) && (*(int *)(DAT_0059f408 + iVar3 * 4) != 0)) {
      if ((*(int *)(param_1 + 0x1c) == 10) || (*(int *)(param_1 + 0x1c) == 9)) {
        uVar5 = 0x14;
      }
      else {
        uVar5 = 0;
      }
      uVar7 = 1;
      uVar6 = 0;
      uVar8 = _DAT_00519e40;
      FUN_00449220(uVar5,0);
      FUN_00499410(uVar6,uVar7,uVar8);
    }
  }
  return;
}



// ================= 00459740 FUN_00459740 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_00459740(CCObject *param_1,float param_2)

{
  float fVar1;
  char cVar2;
  int iVar3;
  int iVar4;
  int iVar5;
  undefined2 extraout_var;
  uint3 uVar23;
  undefined4 uVar6;
  CCAction *pCVar7;
  CCNode *pCVar8;
  void *pvVar9;
  int *piVar10;
  int *piVar11;
  undefined4 uVar12;
  CCScaleTo *pCVar13;
  CCFadeIn *pCVar14;
  CCRotateBy *pCVar15;
  CCJumpTo *pCVar16;
  CCFiniteTimeAction *pCVar17;
  CCCallFuncND *pCVar18;
  CCCallFuncND *pCVar19;
  CCDelayTime *pCVar20;
  int iVar21;
  CCSequence *pCVar22;
  int *unaff_EBX;
  int iVar24;
  float10 fVar25;
  int *piStack_54;
  void *pvStack_50;
  int iStack_44;
  float *pfStack_40;
  undefined4 uStack_3c;
  float fStack_38;
  void *apvStack_34 [3];
  CCPoint aCStack_28 [8];
  undefined1 auStack_20 [4];
  undefined1 auStack_1c [4];
  CCPoint aCStack_18 [20];
  
  iVar21 = *(int *)(param_1 + 0x28);
  if ((((-1 < iVar21) && (iVar21 < *(int *)(param_1 + 0x34) - *(int *)(param_1 + 0x30) >> 2)) &&
      (iVar21 = *(int *)(*(int *)(param_1 + 0x30) + iVar21 * 4), iVar21 != 0)) &&
     (*(int **)(iVar21 + 0x1c) != (int *)0x0)) {
    iVar3 = (**(code **)(**(int **)(iVar21 + 0x1c) + 0x48))();
    iVar24 = 0;
    if (0 < iVar3) {
      do {
        iVar4 = (**(code **)(**(int **)(iVar21 + 0x1c) + 0x4c))(iVar24);
        if (((((iVar4 != 0) && (iVar5 = FUN_0043a940(*(undefined4 *)(iVar4 + 0x28)), iVar5 != 0)) &&
             ((iVar5 = *(int *)(iVar5 + 0x128), -1 < iVar5 &&
              ((iVar5 < DAT_0059f40c - DAT_0059f408 >> 2 &&
               (*(int *)(DAT_0059f408 + iVar5 * 4) != 0)))))) && (*(int *)(iVar4 + 0x1c) != 0)) &&
           (*(int *)(*(int *)(iVar4 + 0x1c) + 0x28) != 0)) {
          fVar25 = (float10)FUN_004a5900();
          fVar1 = (float)(fVar25 * ((float10)1 - (float10)0) + (float10)0);
          uVar23 = (uint3)(CONCAT22(extraout_var,
                                    (ushort)(0.0 < fVar1) << 8 | (ushort)NAN(fVar1) << 10 |
                                    (ushort)(fVar1 == 0.0) << 0xe) >> 8);
          if (fVar1 == 0.0) {
            iVar4 = (uint)uVar23 << 8;
          }
          else {
            iVar4 = CONCAT31(uVar23,1);
          }
          uVar12 = _DAT_00519e40;
          uVar6 = FUN_00449220(0,0);
          pCVar7 = (CCAction *)FUN_004979a0(uVar6,iVar4,uVar12);
          pCVar8 = (CCNode *)FUN_00443750();
          cocos2d::CCNode::runAction(pCVar8,pCVar7);
        }
        iVar24 = iVar24 + 1;
      } while (iVar24 < iVar3);
    }
    if (DAT_005a09e7 == '\0') {
      piStack_54 = *(int **)(param_1 + 0x98);
    }
    else {
      piStack_54 = *(int **)(iVar21 + 0x3c);
    }
    if (piStack_54 != (int *)0x0) {
      pvVar9 = (void *)(**(code **)(**(int **)(iVar21 + 0x1c) + 0x48))();
      iStack_44 = 0;
      pfStack_40 = (float *)0x0;
      pvStack_50 = pvVar9;
      apvStack_34[0] = pvVar9;
      if (0 < (int)pvVar9) {
        do {
          iVar3 = (**(code **)(**(int **)(iVar21 + 0x1c) + 0x4c))(pfStack_40);
          if (iVar3 != 0) {
            piVar11 = *(int **)(param_1 + 0x7c);
            piVar10 = *(int **)(param_1 + 0x78);
            if (piVar10 != piVar11) {
              do {
                if (*piVar10 == *(int *)(iVar3 + 0x24)) break;
                piVar10 = piVar10 + 1;
              } while (piVar10 != piVar11);
              if (piVar10 != piVar11) {
                if (*(int *)(iVar3 + 0x1c) == 0) {
                  pCVar8 = (CCNode *)0x0;
                }
                else {
                  pCVar8 = *(CCNode **)(*(int *)(iVar3 + 0x1c) + 0x28);
                }
                cVar2 = (**(code **)(*(int *)(iVar3 + 0x18) + 0x18))();
                if (cVar2 != '\0') {
                  if (*(int *)(iVar3 + 0x1c) == 0) {
                    uVar12 = 0;
                  }
                  else {
                    uVar12 = *(undefined4 *)(*(int *)(iVar3 + 0x1c) + 0x28);
                  }
                  piVar11 = (int *)__RTDynamicCast(uVar12,0,&PTR_vftable_00592c94,
                                                   &PTR_vftable_00592bf4,0);
                  if (piVar11 != (int *)0x0) {
                    (**(code **)(*piVar11 + 0xc))(0);
                  }
                }
                iVar24 = *(int *)pCVar8;
                uStack_3c = (**(code **)(*piStack_54 + 0x1c))(auStack_20);
                iVar4 = (**(code **)(*unaff_EBX + 0x1c))(auStack_1c);
                fVar1 = *(float *)(iVar4 + 4) + (float)_DAT_0052c390;
                pfStack_40 = (float *)(*pfStack_40 + (float)_DAT_0052c3b0);
                uVar12 = cocos2d::CCPoint::CCPoint(aCStack_18,(float)pfStack_40,fVar1);
                (**(code **)(iVar24 + 0x48))(uVar12);
                cocos2d::CCNode::setScale(pCVar8,_DAT_0051f190);
                iVar24 = (**(code **)(*(int *)pCVar8 + 0x9c))();
                if (iVar24 != 0) {
                  piVar11 = (int *)(**(code **)(*(int *)pCVar8 + 0x9c))();
                  (**(code **)(*piVar11 + 0xfc))(pCVar8,500);
                }
                fStack_38 = *(float *)(iVar3 + 0x4c);
                uStack_3c = *(undefined4 *)(iVar3 + 0x48);
                (**(code **)(*(int *)unaff_EBX[7] + 0x38))(apvStack_34,&uStack_3c,1);
                uVar12 = 0;
                pCVar13 = cocos2d::CCScaleTo::actionWithDuration(_DAT_00519e90,1.0);
                pCVar14 = cocos2d::CCFadeIn::actionWithDuration(_DAT_00519e90);
                pCVar15 = cocos2d::CCRotateBy::actionWithDuration
                                    ((float)s_333_Civ_Dwarf_Effects_ArmorBuste_0051d360._0_4_,
                                     _DAT_0052c5d8);
                pCVar16 = cocos2d::CCJumpTo::actionWithDuration
                                    ((float)s_333_Civ_Dwarf_Effects_ArmorBuste_0051d360._0_4_,
                                     aCStack_28,_DAT_0052c30c,1);
                pCVar17 = cocos2d::CCSpawn::actions
                                    ((CCFiniteTimeAction *)pCVar16,pCVar15,pCVar14,pCVar13,uVar12);
                uVar12 = 0;
                pCVar18 = cocos2d::CCCallFuncND::actionWithTarget(param_1,FUN_004551c0,pvStack_50);
                pCVar19 = cocos2d::CCCallFuncND::actionWithTarget(param_1,FUN_00455170,pvStack_50);
                fStack_38 = param_2 + (float)_DAT_0052c5d0 +
                            (float)(int)pvStack_50 * (float)_DAT_0052c2a8;
                pCVar20 = cocos2d::CCDelayTime::actionWithDuration(fStack_38);
                pCVar17 = cocos2d::CCSequence::actions
                                    ((CCFiniteTimeAction *)pCVar20,pCVar19,pCVar17,pCVar18,uVar12);
                cocos2d::CCNode::runAction(pCVar8,(CCAction *)pCVar17);
                fStack_38 = *(float *)(iVar3 + 0x24);
                FUN_004363f0();
                iStack_44 = (int)fVar1 + 1;
                pvStack_50 = (void *)((int)pvStack_50 + -1);
                *piVar10 = -1;
                pvVar9 = apvStack_34[0];
              }
            }
          }
          pfStack_40 = (float *)((int)pfStack_40 + 1);
        } while ((int)pfStack_40 < (int)pvVar9);
        if ((0 < iStack_44) && (cVar2 = (**(code **)(*piStack_54 + 0x18))(), cVar2 != '\0')) {
          iVar21 = (**(code **)(*piStack_54 + 8))();
          pCVar8 = *(CCNode **)(iVar21 + 0x24);
          if (pCVar8 != (CCNode *)0x0) {
            pCVar17 = (CCFiniteTimeAction *)FUN_00497870(0x1e,0,0,_DAT_0052c158,0,0,0);
            pCVar20 = cocos2d::CCDelayTime::actionWithDuration(param_2);
            pCVar22 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar20,pCVar17);
            cocos2d::CCNode::runAction(pCVar8,(CCAction *)pCVar22);
          }
        }
      }
    }
  }
  return;
}



// ================= 00482260 FUN_00482260 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_00482260(CCNode *param_1,undefined4 param_2,undefined4 param_3)

{
  CCNode CVar1;
  int *piVar2;
  void *pvVar3;
  char cVar4;
  uint uVar5;
  SimpleAudioEngine *this;
  CCAction *pCVar6;
  CCScaleTo *pCVar7;
  CCEaseElasticOut *pCVar8;
  CCFadeIn *pCVar9;
  CCSpawn *pCVar10;
  CCDelayTime *pCVar11;
  CCSize *pCVar12;
  CCLabelTTF *this_00;
  undefined4 uVar13;
  char ****ppppcVar14;
  CCLabelBMFont *this_01;
  int iVar15;
  CCNode *pCVar16;
  CCNode **ppCVar17;
  int iVar18;
  CCCallFunc *pCVar19;
  CCFiniteTimeAction *pCVar20;
  CCNode *pCVar21;
  CCAction *unaff_EBX;
  int unaff_ESI;
  int iVar22;
  int *unaff_FS_OFFSET;
  float10 fVar23;
  CCTextAlignment CVar24;
  float fVar25;
  float fVar26;
  DropShadowInfo *pDVar27;
  OutlineFillInfo *pOVar28;
  char *pcVar29;
  undefined4 uVar30;
  bool bVar31;
  uint local_9c;
  CCNode *pCStack_98;
  CCNode *local_94;
  CCFiniteTimeAction *local_90;
  CCNode *pCStack_8c;
  void *pvStack_88;
  int iStack_84;
  undefined4 uStack_80;
  OutlineFillInfo aOStack_7c [8];
  uint uStack_74;
  undefined4 uStack_6c;
  GradientInfo aGStack_68 [4];
  OutlineFillInfo aOStack_64 [4];
  GradientInfo aGStack_60 [8];
  GradientInfo aGStack_58 [8];
  char ***apppcStack_50 [5];
  undefined4 ***pppuStack_3c;
  char ***apppcStack_38 [4];
  uint uStack_28;
  uint uStack_24;
  uint local_1c;
  int local_14;
  undefined1 *puStack_10;
  int iStack_c;
  
  iStack_c = 0xffffffff;
  puStack_10 = &LAB_005031c9;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)&local_9c;
  uVar5 = DAT_00590580 ^ (uint)&stack0xffffff58;
  *unaff_FS_OFFSET = (int)&local_14;
  fVar25 = *(float *)(param_1 + 0x118);
  local_94 = param_1;
  if ((((fVar25 == 0.0) || (iVar15 = *(int *)((int)fVar25 + 0x28), iVar15 < 0)) ||
      (*(int *)((int)fVar25 + 0x34) - *(int *)((int)fVar25 + 0x30) >> 2 <= iVar15)) ||
     (*(int *)(*(int *)((int)fVar25 + 0x30) + iVar15 * 4) == 0)) goto LAB_00482af5;
  if (*(int *)((int)fVar25 + 0xa8c) < 0) {
LAB_004822f2:
    local_9c = local_9c & 0xffffff00;
  }
  else {
    local_9c = CONCAT31(local_9c._1_3_,1);
    if (*(int *)((int)fVar25 + 0xa88) < 0) goto LAB_004822f2;
  }
  FUN_00437710(uVar5);
  cVar4 = FUN_004045d0();
  if (cVar4 != '\0') {
    bVar31 = false;
    this = CocosDenshion::SimpleAudioEngine::sharedEngine();
    CocosDenshion::SimpleAudioEngine::stopBackgroundMusic(this,bVar31);
  }
  if (*(float *)(param_1 + 0x280) == 0.0) {
    FUN_00481f30(param_2,local_9c,param_3);
  }
  if ((*(CCNode **)(param_1 + 0x280) != (CCNode *)0x0) && (*(float *)(param_1 + 0x284) != 0.0)) {
    cocos2d::CCNode::stopAllActions(*(CCNode **)(param_1 + 0x280));
    (**(code **)(**(int **)(param_1 + 0x280) + 0x78))(1);
    pCVar6 = (CCAction *)FUN_00497870(0x1e,0,0,_DAT_0052c158,0,0,0);
    cocos2d::CCNode::runAction(*(CCNode **)(param_1 + 0x280),pCVar6);
    pCVar6 = (CCAction *)FUN_00497870(0x1e,0,0,_DAT_0052c158,0,0,0);
    cocos2d::CCNode::runAction(*(CCNode **)(param_1 + 0x284),pCVar6);
  }
  local_90 = (CCFiniteTimeAction *)0x6;
  FUN_00437710();
  FUN_00437b30();
  if (((int)local_90 <= *(int *)((int)*(float *)(param_1 + 0x118) + 0xa80)) &&
     ((char)local_9c == '\0')) {
    local_9c = ((char)param_2 != '\0') + 1;
    if ((char)param_2 == '\0') {
      FUN_00437710();
    }
    else {
      FUN_00437710();
    }
    FUN_00437b30();
    uStack_24 = 0xf;
    uStack_28 = 0;
    apppcStack_38[0] = (char ***)((uint)apppcStack_38[0] & 0xffffff00);
    iStack_c = 0;
    if (local_9c == 1) {
      pcVar29 = "You were awarded 1 taunt!";
    }
    else {
      pcVar29 = "You were awarded %d taunts!";
    }
    FUN_004d2430(pcVar29,local_9c);
    fVar25 = _DAT_00519ebc;
    pCVar7 = cocos2d::CCScaleTo::actionWithDuration
                       ((float)s_333_Civ_Dwarf_Effects_ArmorBuste_0051d360._0_4_,1.0);
    pCVar8 = cocos2d::CCEaseElasticOut::actionWithAction((CCActionInterval *)pCVar7,fVar25);
    pCVar9 = cocos2d::CCFadeIn::actionWithDuration(_DAT_0052c1cc);
    pCVar10 = cocos2d::CCSpawn::actionOneTwo
                        ((CCFiniteTimeAction *)pCVar9,(CCFiniteTimeAction *)pCVar8);
    pCVar11 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0052c4a0);
    local_90 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar11,pCVar10);
    FUN_00437710();
    cVar4 = FUN_004045d0();
    if (cVar4 == '\0') {
      ppppcVar14 = (char ****)apppcStack_38[0];
      if (uStack_24 < 0x10) {
        ppppcVar14 = apppcStack_38;
      }
      this_01 = cocos2d::CCLabelBMFont::labelWithString((char *)ppppcVar14,"BigNotify.fnt");
      local_9c = CONCAT13(local_9c._3_1_,0xffff9b);
      (*(code *)**(undefined4 **)(this_01 + 0x11c))(&local_9c);
      if (uStack_28 < 0x10) {
        pppuStack_3c = &pppuStack_3c;
      }
      (*(code *)**(undefined4 **)(this_01 + 0x118))(pppuStack_3c);
      iVar15 = *(int *)this_01;
      uVar13 = cocos2d::CCPoint::CCPoint((CCPoint *)aOStack_7c,0.0,_DAT_0052c1b0);
      (**(code **)(iVar15 + 0x48))(uVar13);
      cocos2d::CCNode::setScale((CCNode *)this_01,_DAT_0051f190);
      (**(code **)(*(int *)(this_01 + 0x11c) + 0xc))(0);
      cocos2d::CCNode::runAction((CCNode *)this_01,unaff_EBX);
      (**(code **)(**(int **)(unaff_ESI + 0x280) + 0xec))(this_01,11000);
      param_1 = local_94;
    }
    else {
      cocos2d::DropShadowInfo::DropShadowInfo
                ((DropShadowInfo *)&pvStack_88,1.0,1.0,_DAT_0052c128,0.0,_DAT_0052c12c);
      pCStack_8c = (CCNode *)0xffffffff;
      local_9c = 0xff409299;
      pCStack_98 = (CCNode *)0xff409299;
      cocos2d::OutlineFillInfo::OutlineFillInfo
                (aOStack_64,(_ccColor4B *)&pCStack_98,_DAT_0051f190,(_ccColor4B *)&pCStack_8c);
      iStack_c._0_1_ = 1;
      local_9c = 0xffffffc3;
      pCVar6 = (CCAction *)0xffffffc3;
      cocos2d::GradientInfo::addColor(aGStack_58,0xffffffc3,_DAT_00519e90);
      cocos2d::GradientInfo::addColor(aGStack_60,0xffebeb9b,_DAT_0052c250);
      cocos2d::GradientInfo::addColor(aGStack_68,0xffd6d67d,0x3f800000);
      if (pppuStack_3c < (undefined4 ****)0x10) {
        apppcStack_50[0] = (char ***)apppcStack_50;
      }
      pOVar28 = aOStack_7c;
      pDVar27 = (DropShadowInfo *)&stack0xffffff60;
      fVar25 = _DAT_00519e58;
      fVar26 = _DAT_0052c314;
      pcVar29 = (char *)FUN_00439630();
      CVar24 = 1;
      pCVar12 = (CCSize *)cocos2d::CCSize::CCSize((CCSize *)&pCStack_8c,_DAT_0052c308,_DAT_0052c30c)
      ;
      this_00 = cocos2d::CCLabelTTF::labelWithString
                          ((char *)apppcStack_50[0],pCVar12,CVar24,pcVar29,fVar25,fVar26,pDVar27,
                           pOVar28);
      (**(code **)(*(int *)(this_00 + 0x108) + 0xc))(0);
      iVar15 = *(int *)this_00;
      uVar13 = cocos2d::CCPoint::CCPoint((CCPoint *)&pvStack_88,0.0,_DAT_0052c1b0);
      (**(code **)(iVar15 + 0x48))(uVar13);
      (**(code **)(*(int *)this_00 + 0x118))(_DAT_0051f190);
      cocos2d::CCNode::runAction((CCNode *)this_00,pCVar6);
      (**(code **)(**(int **)(param_1 + 0x280) + 0xec))(this_00,11000);
      iStack_c = (uint)iStack_c._1_3_ << 8;
      cocos2d::OutlineFillInfo::~OutlineFillInfo(aOStack_64);
    }
    FUN_00402850();
  }
  fVar25 = *(float *)(param_1 + 0x118);
  if ((char)param_2 == '\0') {
    local_90 = (CCFiniteTimeAction *)(uint)(*(int *)((int)fVar25 + 0x28) == 0);
  }
  else {
    local_90 = *(CCFiniteTimeAction **)((int)fVar25 + 0x28);
  }
  pvStack_88 = (void *)0x0;
  iStack_84 = 0;
  uStack_80 = 0;
  iStack_c = 2;
  piVar2 = *(int **)((int)fVar25 + 0x9c);
  if (piVar2 != (int *)0x0) {
    iVar22 = 0;
    iVar15 = (**(code **)(*piVar2 + 0x48))();
    if (0 < iVar15) {
      do {
        local_9c = (**(code **)(*piVar2 + 0x58))(iVar22);
        if (-1 < (int)local_9c) {
          FUN_004363f0();
          param_1 = pCStack_98;
        }
        iVar22 = iVar22 + 1;
        iVar15 = (**(code **)(*piVar2 + 0x48))();
      } while (iVar22 < iVar15);
    }
  }
  fVar25 = *(float *)(param_1 + 0x118);
  iVar15 = *(int *)((int)fVar25 + 0x28);
  if ((iVar15 < 0) || (*(int *)((int)fVar25 + 0x34) - *(int *)((int)fVar25 + 0x30) >> 2 <= iVar15))
  {
    iVar15 = 0;
  }
  else {
    iVar15 = *(int *)(*(int *)((int)fVar25 + 0x30) + iVar15 * 4);
  }
  piVar2 = *(int **)(iVar15 + 0x1c);
  if (piVar2 != (int *)0x0) {
    iVar22 = 0;
    iVar15 = (**(code **)(*piVar2 + 0x48))();
    if (0 < iVar15) {
      do {
        local_9c = (**(code **)(*piVar2 + 0x58))(iVar22);
        if (-1 < (int)local_9c) {
          FUN_004363f0();
          param_1 = pCStack_98;
        }
        iVar22 = iVar22 + 1;
        iVar15 = (**(code **)(*piVar2 + 0x48))();
      } while (iVar22 < iVar15);
    }
  }
  uStack_74 = iStack_84 - (int)pvStack_88 >> 2;
  local_9c = 0;
  if (uStack_74 != 0) {
    do {
      iVar15 = *(int *)((int)pvStack_88 + local_9c * 4);
      fVar25 = *(float *)(param_1 + 0x118);
      if ((((-1 < iVar15) &&
           (iVar15 < *(int *)((int)fVar25 + 0x44) - *(int *)((int)fVar25 + 0x40) >> 2)) &&
          (iVar15 = *(int *)(*(int *)((int)fVar25 + 0x40) + iVar15 * 4), param_1 = local_94,
          iVar15 != 0)) &&
         (cVar4 = (**(code **)(*(int *)(iVar15 + 0x18) + 0x18))(), param_1 = local_94, cVar4 != '\0'
         )) {
        iVar22 = (**(code **)(*(int *)(iVar15 + 0x18) + 8))();
        uStack_6c = *(undefined4 *)(iVar22 + 0x28);
        iVar22 = *(int *)(iVar15 + 0x28);
        CVar1 = ((CCNode *)DAT_0059f370[1])[0x15];
        pCVar16 = (CCNode *)DAT_0059f370[1];
        pCStack_98 = (CCNode *)DAT_0059f370;
        while (pCVar21 = pCVar16, CVar1 == (CCNode)0x0) {
          if ((int)*(float *)(pCVar21 + 0xc) < iVar22) {
            pCVar16 = *(CCNode **)(pCVar21 + 8);
            pCVar21 = pCStack_98;
          }
          else {
            pCVar16 = *(CCNode **)pCVar21;
          }
          CVar1 = pCVar16[0x15];
          pCStack_98 = pCVar21;
        }
        if ((pCStack_98 == (CCNode *)DAT_0059f370) || (iVar22 < (int)*(float *)(pCStack_98 + 0xc)))
        {
          pCStack_8c = (CCNode *)DAT_0059f370;
          ppCVar17 = &pCStack_8c;
        }
        else {
          ppCVar17 = &pCStack_98;
        }
        if (*ppCVar17 == (CCNode *)DAT_0059f370) {
          if ((iVar22 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar22)) {
            iVar18 = 0;
          }
          else {
            iVar18 = *(int *)(DAT_0059f35c + iVar22 * 4);
          }
        }
        else {
          iVar18 = *(int *)(DAT_0059f35c + (int)*(float *)(*ppCVar17 + 0x10) * 4);
        }
        param_1 = local_94;
        if ((((*(int *)(iVar18 + 8) == 0) && (*(int *)(iVar15 + 0x30) != 10)) &&
            (*(int *)(iVar15 + 0x30) != 9)) &&
           (iVar22 = FUN_0043a940(iVar22), param_1 = local_94, (*(byte *)(iVar22 + 0x199) & 4) == 0)
           ) {
          if ((CCFiniteTimeAction *)*(uint *)(iVar15 + 0x2c) == local_90) {
            fVar23 = (float10)FUN_004a5900();
            pCVar16 = (CCNode *)(float)(fVar23 * ((float10)1 - (float10)0) + (float10)0);
            uVar30 = 1;
            uVar13 = _DAT_00519e40;
            pCStack_98 = pCVar16;
          }
          else {
            fVar23 = (float10)FUN_004a5900();
            pCVar16 = (CCNode *)(float)(fVar23 * ((float10)1 - (float10)0) + (float10)0);
            uVar30 = 1;
            uVar13 = _DAT_00519e40;
            pCStack_98 = pCVar16;
            FUN_00449220(0x2a,0);
          }
          FUN_00499410(pCVar16,uVar30,uVar13);
          param_1 = local_94;
        }
      }
      local_9c = local_9c + 1;
    } while (local_9c < uStack_74);
  }
  pvVar3 = pvStack_88;
  if ((*(byte *)(*(int *)(param_1 + 0x118) + 0xa84) & 8) != 0) {
    pCVar19 = cocos2d::CCCallFunc::actionWithTarget((CCObject *)param_1,FUN_00482b20);
    uVar13 = 0;
    pCVar11 = cocos2d::CCDelayTime::actionWithDuration(_DAT_0052c614);
    pCVar20 = cocos2d::CCSequence::actions((CCFiniteTimeAction *)pCVar11,pCVar19,uVar13);
    cocos2d::CCNode::runAction(param_1,(CCAction *)pCVar20);
  }
  if (pvVar3 != (void *)0x0) {
    operator_delete(pvVar3);
  }
LAB_00482af5:
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)&local_9c);
  return;
}



// ================= 00458f10 FUN_00458f10 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_00458f10(int param_1,int param_2)

{
  CCNode *this;
  char cVar1;
  int iVar2;
  int iVar3;
  undefined4 uVar4;
  CCFiniteTimeAction *pCVar5;
  CCDelayTime *pCVar6;
  CCSequence *pCVar7;
  undefined4 uVar8;
  undefined4 uVar9;
  int local_10;
  int local_c;
  
  FUN_004590b0();
  local_c = 0;
  iVar2 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x48))();
  if (0 < iVar2) {
    do {
      iVar2 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x4c))(local_c);
      if ((iVar2 != 0) && (cVar1 = (**(code **)(*(int *)(iVar2 + 0x18) + 0x18))(), cVar1 != '\0')) {
        iVar3 = *(int *)(iVar2 + 0x28);
        FUN_0043ab00();
        if (local_10 == DAT_0059f370) {
          if ((-1 < iVar3) && (iVar3 < DAT_0059f360 - DAT_0059f35c >> 2)) goto LAB_00458fb2;
          iVar3 = 0;
        }
        else {
          iVar3 = *(int *)(local_10 + 0x10);
LAB_00458fb2:
          iVar3 = *(int *)(DAT_0059f35c + iVar3 * 4);
        }
        if ((((*(int *)(iVar3 + 8) == 0) && (*(int *)(iVar2 + 0x30) != 10)) &&
            (*(int *)(iVar2 + 0x30) != 9)) &&
           ((*(int *)(iVar2 + 0x2c) == param_2 &&
            (iVar3 = FUN_0043a940(*(undefined4 *)(iVar2 + 0x28)),
            (*(byte *)(iVar3 + 0x199) & 4) == 0)))) {
          iVar2 = (**(code **)(*(int *)(iVar2 + 0x18) + 8))();
          this = *(CCNode **)(iVar2 + 0x28);
          cocos2d::CCNode::stopAllActions(this);
          uVar8 = 0;
          uVar9 = _DAT_00519e40;
          uVar4 = FUN_00449220(0,0);
          pCVar5 = (CCFiniteTimeAction *)FUN_00497870(0x28,0,0,_DAT_0052c158,uVar4,uVar8,uVar9);
          pCVar6 = cocos2d::CCDelayTime::actionWithDuration(0.0);
          pCVar7 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar6,pCVar5);
          cocos2d::CCNode::runAction(this,(CCAction *)pCVar7);
          FUN_004363f0();
        }
      }
      local_c = local_c + 1;
      iVar2 = (**(code **)(**(int **)(param_1 + 0x9c) + 0x48))();
    } while (local_c < iVar2);
  }
  return;
}



// ================= 004590b0 FUN_004590b0 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_004590b0(void)

{
  CCNode *this;
  char cVar1;
  int iVar2;
  undefined4 uVar3;
  CCAction *pCVar4;
  int unaff_EDI;
  undefined4 uVar5;
  undefined4 uVar6;
  undefined4 uVar7;
  undefined4 uVar8;
  undefined4 uVar9;
  undefined4 uVar10;
  undefined4 local_8;
  
  local_8 = 0;
  if (*(int *)(unaff_EDI + 0xab8) - *(int *)(unaff_EDI + 0xab4) >> 2 != 0) {
    do {
      iVar2 = *(int *)(*(int *)(unaff_EDI + 0xab4) + local_8 * 4);
      if (((-1 < iVar2) && (iVar2 < *(int *)(unaff_EDI + 0x44) - *(int *)(unaff_EDI + 0x40) >> 2))
         && (iVar2 = *(int *)(*(int *)(unaff_EDI + 0x40) + iVar2 * 4), iVar2 != 0)) {
        cVar1 = (**(code **)(*(int *)(iVar2 + 0x18) + 0x18))();
        if (cVar1 != '\0') {
          iVar2 = (**(code **)(*(int *)(iVar2 + 0x18) + 8))();
          this = *(CCNode **)(iVar2 + 0x28);
          uVar9 = 0;
          uVar8 = 0xffffffff;
          uVar6 = 0;
          uVar5 = 1;
          uVar7 = _DAT_0052c158;
          uVar10 = _DAT_00519e40;
          uVar3 = FUN_00449220(0,0);
          pCVar4 = (CCAction *)FUN_00497870(uVar3,uVar5,uVar6,uVar7,uVar8,uVar9,uVar10);
          cocos2d::CCNode::runAction(this,pCVar4);
        }
      }
      local_8 = local_8 + 1;
    } while (local_8 < (uint)(*(int *)(unaff_EDI + 0xab8) - *(int *)(unaff_EDI + 0xab4) >> 2));
  }
  return;
}



// ================= 0042d720 FUN_0042d720 =================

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



// ================= 0044af60 FUN_0044af60 =================

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_0044af60(int param_1,float param_2,void *param_3)

{
  float *pfVar1;
  char cVar2;
  undefined4 in_EAX;
  int iVar3;
  undefined4 uVar4;
  undefined4 uVar5;
  CCObject *pCVar6;
  CCCallFuncND *pCVar7;
  undefined4 *puVar8;
  CCFadeOut *pCVar9;
  CCFiniteTimeAction *pCVar10;
  CCSpawn *pCVar11;
  CCDelayTime *pCVar12;
  CCFiniteTimeAction *pCVar13;
  CCSequence *pCVar14;
  CCNode *this;
  int *piVar15;
  int iVar16;
  float10 fVar17;
  undefined4 uVar18;
  undefined1 local_24 [8];
  undefined4 local_1c;
  undefined4 local_18;
  undefined4 local_14;
  undefined4 local_10;
  undefined4 local_c;
  CCFiniteTimeAction *local_8;
  
  if (*(int *)(param_1 + 0x44) == 0) {
    return;
  }
  if (*(int *)(param_1 + 0x1c) == 0) {
    return;
  }
  if (*(int *)(*(int *)(param_1 + 0x1c) + 0x28) == 0) {
    return;
  }
  iVar3 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  if (iVar3 == 0) {
    return;
  }
  iVar3 = *(int *)(iVar3 + 0x128);
  if (iVar3 < 0) {
    return;
  }
  if (DAT_0059f40c - DAT_0059f408 >> 2 <= iVar3) {
    return;
  }
  if (*(int *)(DAT_0059f408 + iVar3 * 4) == 0) {
    return;
  }
  if ((DAT_005a13c0 - (int)DAT_005a13bc & 0xfffffffcU) != 4) {
    switch(param_2) {
    case 2.10195e-44:
    case 2.24208e-44:
    case 2.38221e-44:
    case 2.52234e-44:
      FUN_004496a0();
      (**(code **)(**(int **)(param_1 + 0x44) + 0x38))(&local_14);
      FUN_0044dfb0();
      param_3 = (void *)FUN_004f30a0();
      iVar3 = FUN_004491e0();
      if (iVar3 != 0) {
        param_3 = (void *)FUN_004f30a0();
      }
      local_1c = local_14;
      local_18 = local_10;
      fVar17 = (float10)FUN_00431590();
      local_8 = (CCFiniteTimeAction *)(float)fVar17;
      local_8 = (CCFiniteTimeAction *)FUN_004497f0(local_8);
      uVar18 = 0;
      uVar5 = _DAT_00519e40;
      uVar4 = FUN_00449220(0,1);
      uVar5 = FUN_00497870(param_2,0,0,_DAT_0052c158,uVar4,uVar18,uVar5);
      if (*(int *)(param_1 + 0x1c) == 0) {
        pCVar6 = (CCObject *)0x0;
      }
      else {
        pCVar6 = *(CCObject **)(*(int *)(param_1 + 0x1c) + 0x28);
      }
      uVar4 = 0;
      pCVar7 = cocos2d::CCCallFuncND::actionWithTarget(pCVar6,FUN_0043d580,param_3);
      pCVar10 = cocos2d::CCSpawn::actions(local_8,uVar5,pCVar7,uVar4);
      pCVar12 = cocos2d::CCDelayTime::actionWithDuration
                          ((float)DAT_005a13bc[(DAT_005a13c0 - (int)DAT_005a13bc >> 2) + -1]);
      pCVar10 = (CCFiniteTimeAction *)
                cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar12,pCVar10);
      for (iVar3 = (DAT_005a13c0 - (int)DAT_005a13bc >> 2) + -2; -1 < iVar3; iVar3 = iVar3 + -1) {
        local_8 = (CCFiniteTimeAction *)(DAT_005a13bc + iVar3);
        pCVar13 = (CCFiniteTimeAction *)FUN_004979a0(param_2,0,0);
        pCVar12 = cocos2d::CCDelayTime::actionWithDuration(*(float *)local_8);
        pCVar14 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar12,pCVar13);
        pCVar10 = (CCFiniteTimeAction *)
                  cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar14,pCVar10);
      }
      if (*(int *)(param_1 + 0x1c) != 0) {
        cocos2d::CCNode::runAction
                  (*(CCNode **)(*(int *)(param_1 + 0x1c) + 0x28),(CCAction *)pCVar10);
        return;
      }
      cocos2d::CCNode::runAction((CCNode *)0x0,(CCAction *)pCVar10);
      return;
    case 2.66247e-44:
      FUN_004496a0();
      (**(code **)(**(int **)(param_1 + 0x44) + 0x38))(&local_14);
      puVar8 = (undefined4 *)(**(code **)(**(int **)(param_1 + 0x44) + 0x38))(local_24);
      local_1c = *puVar8;
      local_18 = puVar8[1];
      pCVar10 = (CCFiniteTimeAction *)FUN_004497f0(_DAT_00519e90);
      pCVar13 = (CCFiniteTimeAction *)FUN_00497870(param_2,0,0,_DAT_0052c158,0x14,0,_DAT_00519e40);
      pCVar11 = cocos2d::CCSpawn::actionOneTwo(pCVar10,pCVar13);
      pCVar12 = cocos2d::CCDelayTime::actionWithDuration
                          ((float)DAT_005a13bc[(DAT_005a13c0 - (int)DAT_005a13bc >> 2) + -1]);
      pCVar10 = (CCFiniteTimeAction *)
                cocos2d::CCSequence::actionOneTwo
                          ((CCFiniteTimeAction *)pCVar12,(CCFiniteTimeAction *)pCVar11);
      for (iVar3 = (DAT_005a13c0 - (int)DAT_005a13bc >> 2) + -2; -1 < iVar3; iVar3 = iVar3 + -1) {
        pfVar1 = (float *)(DAT_005a13bc + iVar3);
        pCVar13 = (CCFiniteTimeAction *)FUN_004979a0(0xf,0,0);
        pCVar12 = cocos2d::CCDelayTime::actionWithDuration(*pfVar1);
        pCVar14 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar12,pCVar13);
        pCVar10 = (CCFiniteTimeAction *)
                  cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar14,pCVar10);
      }
      if (*(int *)(param_1 + 0x1c) != 0) {
        cocos2d::CCNode::runAction
                  (*(CCNode **)(*(int *)(param_1 + 0x1c) + 0x28),(CCAction *)pCVar10);
        return;
      }
      cocos2d::CCNode::runAction((CCNode *)0x0,(CCAction *)pCVar10);
      return;
    default:
      FUN_004496e0(param_2,in_EAX,0);
      return;
    case 2.94273e-44:
      goto switchD_0044b023_caseD_15;
    }
  }
  local_c = 0xffffffff;
  local_8 = (CCFiniteTimeAction *)0xffffffff;
  FUN_00449820(param_1,param_2,param_3,*DAT_005a13bc,&local_c);
  return;
switchD_0044b023_caseD_15:
  FUN_004496a0();
  iVar3 = FUN_00443710();
  if (iVar3 != 0) {
    iVar3 = FUN_00443710();
    if ((((*(int **)(iVar3 + 0x54) != (int *)0x0) && (iVar3 = **(int **)(iVar3 + 0x54), -1 < iVar3))
        && (iVar3 < DAT_0059f484 - DAT_0059f480 >> 2)) && (*(int *)(DAT_0059f480 + iVar3 * 4) != 0))
    {
      pCVar9 = cocos2d::CCFadeOut::actionWithDuration(_DAT_0051f190);
      pCVar10 = (CCFiniteTimeAction *)FUN_004979a0(param_2,0,0);
      pCVar11 = cocos2d::CCSpawn::actionOneTwo(pCVar10,(CCFiniteTimeAction *)pCVar9);
      goto LAB_0044b3b2;
    }
  }
  pCVar11 = (CCSpawn *)cocos2d::CCFadeOut::actionWithDuration(_DAT_0051f190);
LAB_0044b3b2:
  pCVar12 = cocos2d::CCDelayTime::actionWithDuration
                      ((float)DAT_005a13bc[(DAT_005a13c0 - (int)DAT_005a13bc >> 2) + -1]);
  pCVar10 = (CCFiniteTimeAction *)
            cocos2d::CCSequence::actionOneTwo
                      ((CCFiniteTimeAction *)pCVar12,(CCFiniteTimeAction *)pCVar11);
  param_2 = 0.0;
  for (iVar3 = (DAT_005a13c0 - (int)DAT_005a13bc >> 2) + -2; -1 < iVar3; iVar3 = iVar3 + -1) {
    pfVar1 = (float *)(DAT_005a13bc + iVar3);
    pCVar13 = (CCFiniteTimeAction *)FUN_004979a0(0xf,0,0);
    pCVar12 = cocos2d::CCDelayTime::actionWithDuration(*pfVar1);
    pCVar14 = cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar12,pCVar13);
    pCVar10 = (CCFiniteTimeAction *)
              cocos2d::CCSequence::actionOneTwo((CCFiniteTimeAction *)pCVar14,pCVar10);
    param_2 = (float)DAT_005a13bc[iVar3] + param_2;
  }
  if (*(int *)(param_1 + 0x1c) == 0) {
    this = (CCNode *)0x0;
  }
  else {
    this = *(CCNode **)(*(int *)(param_1 + 0x1c) + 0x28);
  }
  cocos2d::CCNode::runAction(this,(CCAction *)pCVar10);
  cVar2 = (**(code **)(*(int *)(param_1 + 0x18) + 0x18))();
  if (cVar2 == '\0') {
    return;
  }
  iVar3 = *(int *)(param_1 + 0x1c);
  piVar15 = *(int **)(iVar3 + 0x2c);
  if (piVar15 != (int *)0x0) {
    (**(code **)(*piVar15 + 0x78))(0);
  }
  FUN_0043ffb0();
  iVar16 = 0;
  piVar15 = (int *)(iVar3 + 0x40);
  do {
    if (((iVar16 != -1) && (iVar16 < 0x1b)) && (*piVar15 != 0)) {
      FUN_0043d920(*piVar15,1,param_2,1,0);
    }
    iVar16 = iVar16 + 1;
    piVar15 = piVar15 + 1;
  } while (iVar16 < 0x1b);
  return;
}



