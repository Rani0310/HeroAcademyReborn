// ==== 00443790  size=843  class=[Entity]  FUN_00443790 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined1 __thiscall FUN_00443790(int param_1,int param_2)

{
  int iVar1;
  char cVar2;
  CCDirector *this;
  int iVar3;
  CCAction *pCVar4;
  CCScaleTo *pCVar5;
  CCEaseOut *pCVar6;
  CCFiniteTimeAction *pCVar7;
  CCNode *this_00;
  int iVar8;
  int *piVar9;
  float fVar10;
  CCPoint *pCVar11;
  undefined4 uVar12;
  undefined4 *puVar13;
  int local_20;
  undefined4 local_18;
  undefined4 local_14;
  CCPoint local_10 [12];
  
  local_14 = *(undefined4 *)(param_2 + 0x1c);
  local_18 = *(undefined4 *)(param_2 + 0x18);
  puVar13 = &local_18;
  pCVar11 = local_10;
  this = cocos2d::CCDirector::sharedDirector();
  cocos2d::CCDirector::convertToScene(this,pCVar11);
  cVar2 = FUN_004433d0(puVar13);
  if (cVar2 == '\0') {
    return 0;
  }
  iVar3 = FUN_0043a940(*(undefined4 *)(param_1 + 0x14));
  iVar1 = DAT_0059f484;
  iVar8 = DAT_0059f480;
  if (iVar3 == 0) {
    local_20 = 0;
  }
  else {
    iVar3 = *(int *)(iVar3 + 0x128);
    if ((iVar3 < 0) || (DAT_0059f40c - DAT_0059f408 >> 2 <= iVar3)) {
      local_20 = 0;
    }
    else {
      local_20 = *(int *)(DAT_0059f408 + iVar3 * 4);
    }
  }
  if ((*(int *)(*(int *)(param_1 + 8) + 0xcc) == 0) && (local_20 != 0)) {
    if (*(int *)(param_1 + 0x1c) == 1) {
      iVar3 = FUN_00443710();
      if ((((*(int **)(iVar3 + 0x10) == (int *)0x0) || (iVar3 = **(int **)(iVar3 + 0x10), iVar3 < 0)
           ) || (iVar1 - iVar8 >> 2 <= iVar3)) || (*(int *)(iVar8 + iVar3 * 4) == 0))
      goto LAB_00443892;
      pCVar4 = (CCAction *)FUN_004979a0(4,1,_DAT_00519e40);
    }
    else {
LAB_00443892:
      if ((((*(int **)(local_20 + 8) == (int *)0x0) || (iVar3 = **(int **)(local_20 + 8), iVar3 < 0)
           ) || ((iVar1 - iVar8 >> 2 <= iVar3 ||
                 ((*(int *)(iVar8 + iVar3 * 4) == 0 || (*(int *)(param_1 + 0x1c) == 10)))))) ||
         (*(int *)(param_1 + 0x1c) == 9)) goto LAB_00443927;
      uVar12 = 0;
      fVar10 = _DAT_0052c12c;
      pCVar5 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c538,_DAT_00519edc);
      pCVar6 = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar5,fVar10);
      pCVar7 = (CCFiniteTimeAction *)FUN_004979a0(2,1,_DAT_00519e40,pCVar6,uVar12);
      pCVar4 = (CCAction *)cocos2d::CCSpawn::actions(pCVar7);
    }
  }
  else {
LAB_00443927:
    fVar10 = _DAT_0052c12c;
    pCVar5 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0052c538,_DAT_00519edc);
    pCVar4 = (CCAction *)cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar5,fVar10);
  }
  iVar8 = *(int *)(param_1 + 0x1c);
  if (iVar8 == 1) {
    (**(code **)(*(int *)(param_1 + 4) + 0x24))(1000);
LAB_00443974:
    if (*(int *)(param_1 + 8) == 0) {
LAB_004439a5:
      this_00 = (CCNode *)0x0;
    }
    else {
      this_00 = *(CCNode **)(*(int *)(param_1 + 8) + 0x28);
    }
  }
  else {
    if ((((iVar8 == 2) || (iVar8 == 3)) || (iVar8 == 4)) || (iVar8 == 5)) goto LAB_00443974;
    if (iVar8 != 9) goto LAB_004439b0;
    if (*(int *)(param_1 + 8) == 0) goto LAB_004439a5;
    this_00 = *(CCNode **)(*(int *)(param_1 + 8) + 0x28);
  }
  cocos2d::CCNode::runAction(this_00,pCVar4);
LAB_004439b0:
  cVar2 = FUN_004433d0();
  if (cVar2 != '\0') {
    piVar9 = *(int **)(*(int *)(param_1 + 0xc) + 0x9c);
    if (piVar9 != (int *)0x0) {
      (**(code **)(*piVar9 + 0xb8))(*(undefined4 *)(param_1 + 0x10));
    }
    if (DAT_005a09e7 == '\0') {
      piVar9 = *(int **)(*(int *)(param_1 + 0xc) + 0x98);
    }
    else {
      iVar8 = *(int *)(param_1 + 0xc);
      iVar1 = *(int *)(iVar8 + 0x28);
      piVar9 = piRam0000003c;
      if ((-1 < iVar1) && (iVar1 < *(int *)(iVar8 + 0x34) - *(int *)(iVar8 + 0x30) >> 2)) {
        piVar9 = *(int **)(*(int *)(*(int *)(iVar8 + 0x30) + iVar1 * 4) + 0x3c);
      }
    }
    if (((piVar9 != (int *)0x0) && (iVar8 = (**(code **)(*piVar9 + 8))(), iVar8 != 0)) &&
       (*(int *)(param_1 + 0x1c) == 1)) {
      (**(code **)(*piVar9 + 8))();
      FUN_00499410(0,1,_DAT_00519e40);
    }
    *(undefined1 *)(param_1 + 0x20) = 1;
    if (*(int *)(param_1 + 0x1c) == 2) {
      FUN_0043a940(*(undefined4 *)(param_1 + 0x14));
      FUN_0044f5f0(param_1 + -0x14);
      cVar2 = FUN_0045a780();
      if (cVar2 != '\0') {
        FUN_0045bea0();
        *(undefined4 *)(param_1 + 0x60) = 1;
      }
    }
    else {
      FUN_0043a940(*(undefined4 *)(param_1 + 0x14));
      FUN_0044f5f0(param_1 + -0x14);
    }
  }
  if ((DAT_0059edbc != 0) && (*(int *)(DAT_0059edbc + 0x2c8) != 0)) {
    FUN_0049f910();
  }
  return 1;
}



// ==== 00453320  size=479  class=[GameBoard]  FUN_00453320 ====

int __thiscall
FUN_00453320(int *param_1,uint *param_2,int *param_3,int param_4,char param_5,int *param_6,
            int *param_7)

{
  void *_Dst;
  int *piVar1;
  int *piVar2;
  int iVar3;
  uint uVar4;
  uint uVar5;
  uint uVar6;
  uint uVar7;
  int aiStack_1c [2];
  int *local_14;
  int local_10;
  int local_c;
  
  if (param_4 < 0) {
    return 0;
  }
  _Dst = (void *)*param_2;
  local_14 = param_1;
  if (_Dst != (void *)param_2[1]) {
    memmove(_Dst,(void *)param_2[1],0);
    param_2[1] = (uint)_Dst;
  }
  uVar5 = param_6[1] - param_4;
  if ((int)uVar5 <= param_7[1] + param_4) {
    do {
      uVar7 = *param_6 - param_4;
      if ((int)uVar7 <= *param_7 + param_4) {
        do {
          if ((param_5 == '\0') ||
             ((int)(((uVar7 ^ (int)uVar7 >> 0x1f) - ((int)uVar7 >> 0x1f)) +
                   ((uVar5 ^ (int)uVar5 >> 0x1f) - ((int)uVar5 >> 0x1f))) <= param_4)) {
            local_10 = *param_3 + uVar7;
            local_c = param_3[1] + uVar5;
            aiStack_1c[1] = uVar7;
            iVar3 = (**(code **)(*local_14 + 0x54))(&local_10);
            aiStack_1c[0] = iVar3;
            if (-1 < iVar3) {
              piVar1 = (int *)param_2[1];
              if ((aiStack_1c < piVar1) && (piVar2 = (int *)*param_2, piVar2 <= aiStack_1c)) {
                if (piVar1 == (int *)param_2[2]) {
                  uVar4 = (int)piVar1 - (int)piVar2 >> 2;
                  if (0x3ffffffe < uVar4) {
LAB_004534f4:
                    /* WARNING: Subroutine does not return */
                    std::_Xlength_error("vector<T> too long");
                  }
                  uVar4 = uVar4 + 1;
                  uVar6 = (int)param_2[2] - (int)piVar2 >> 2;
                  if (uVar6 < uVar4) {
                    if (0x3fffffff - (uVar6 >> 1) < uVar6) {
                      uVar6 = 0;
                    }
                    else {
                      uVar6 = uVar6 + (uVar6 >> 1);
                    }
                    if (uVar6 < uVar4) {
                      uVar6 = uVar4;
                    }
                    FUN_00403590(uVar6);
                    uVar7 = aiStack_1c[1];
                  }
                }
                if ((undefined4 *)param_2[1] != (undefined4 *)0x0) {
                  *(undefined4 *)param_2[1] =
                       *(undefined4 *)(*param_2 + ((int)aiStack_1c - (int)piVar2 >> 2) * 4);
                }
              }
              else {
                if (piVar1 == (int *)param_2[2]) {
                  uVar4 = (int)((int)piVar1 - *param_2) >> 2;
                  if (0x3ffffffe < uVar4) goto LAB_004534f4;
                  uVar4 = uVar4 + 1;
                  uVar6 = (int)((int)param_2[2] - *param_2) >> 2;
                  if (uVar6 < uVar4) {
                    if (0x3fffffff - (uVar6 >> 1) < uVar6) {
                      uVar6 = 0;
                    }
                    else {
                      uVar6 = uVar6 + (uVar6 >> 1);
                    }
                    if (uVar6 < uVar4) {
                      uVar6 = uVar4;
                    }
                    FUN_00403590(uVar6);
                    uVar7 = aiStack_1c[1];
                  }
                }
                if ((int *)param_2[1] != (int *)0x0) {
                  *(int *)param_2[1] = iVar3;
                }
              }
              param_2[1] = param_2[1] + 4;
            }
          }
          uVar7 = uVar7 + 1;
        } while ((int)uVar7 <= *param_7 + param_4);
      }
      uVar5 = uVar5 + 1;
    } while ((int)uVar5 <= param_7[1] + param_4);
  }
  return (int)(param_2[1] - *param_2) >> 2;
}



// ==== 00453500  size=426  class=[GameBoard]  FUN_00453500 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

int __thiscall FUN_00453500(int *param_1,int *param_2,int *param_3,int *param_4,char param_5)

{
  void *_Dst;
  int iVar1;
  int iVar2;
  int iVar3;
  int iVar4;
  int iVar5;
  int iVar6;
  float local_2c;
  int local_18;
  int local_10;
  int local_c;
  
  _Dst = (void *)*param_2;
  if (_Dst != (void *)param_2[1]) {
    memmove(_Dst,(void *)param_2[1],0);
    param_2[1] = (int)_Dst;
  }
  iVar4 = *param_4 - *param_3;
  iVar2 = param_4[1];
  iVar1 = param_3[1];
  if ((iVar4 < 0) || ((iVar4 == 0 && (iVar2 - iVar1 < 0)))) {
    local_18 = *param_3;
    iVar6 = *param_4;
    iVar5 = param_4[1];
    iVar3 = param_3[1];
  }
  else {
    local_18 = *param_4;
    iVar6 = *param_3;
    iVar5 = param_3[1];
    iVar3 = param_4[1];
  }
  if (iVar4 == 0) {
    if (iVar5 <= iVar3) {
      do {
        if (((param_5 != '\0') ||
            (((iVar6 != *param_3 || (iVar5 != param_3[1])) &&
             ((iVar6 != *param_4 || (iVar5 != param_4[1])))))) &&
           (local_10 = iVar6, local_c = iVar5, iVar2 = (**(code **)(*param_1 + 0x54))(&local_10),
           -1 < iVar2)) {
          FUN_004363f0();
        }
        iVar5 = iVar5 + 1;
      } while (iVar5 <= iVar3);
      return param_2[1] - *param_2 >> 2;
    }
  }
  else {
    local_2c = 0.0;
    for (; iVar6 <= local_18; iVar6 = iVar6 + 1) {
      if ((param_5 != '\0') ||
         (((iVar6 != *param_3 || (iVar5 != param_3[1])) &&
          ((iVar6 != *param_4 || (iVar5 != param_4[1])))))) {
        local_10 = iVar6;
        local_c = iVar5;
        iVar3 = (**(code **)(*param_1 + 0x54))(&local_10);
        if (-1 < iVar3) {
          FUN_004363f0();
        }
        local_2c = (float)(iVar2 - iVar1) / (float)iVar4 + local_2c;
        if (_DAT_0051f190 <= local_2c) {
          local_2c = local_2c - (float)_DAT_0052c178;
          iVar5 = iVar5 + 1;
        }
      }
    }
  }
  return param_2[1] - *param_2 >> 2;
}



// ==== 004526d0  size=419  class=[GameBoard]  FUN_004526d0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_004526d0(int *param_1,int *param_2,float *param_3)

{
  float fVar1;
  float *pfVar2;
  undefined4 uVar3;
  int iVar4;
  int iVar5;
  float unaff_EBX;
  int iVar6;
  float10 fVar7;
  float local_28;
  float local_24;
  undefined1 auStack_20 [8];
  undefined4 uStack_18;
  undefined1 auStack_14 [4];
  undefined1 local_10 [12];
  
  iVar6 = -1;
  fVar7 = (float10)FUN_00452510();
  local_28 = (float)fVar7;
  fVar7 = (float10)FUN_00452510();
  local_24 = (float)fVar7;
  pfVar2 = (float *)(**(code **)(*param_1 + 0x20))(local_10);
  local_28 = (1.0 - local_28) * *pfVar2 * (float)_DAT_0052c130;
  if (param_1[1] == 0) {
    cocos2d::CCSize::CCSize((CCSize *)&local_24,0.0,0.0);
  }
  else {
    pfVar2 = (float *)(**(code **)(*(int *)param_1[1] + 0x14))();
    local_24 = *pfVar2;
    auStack_20._0_4_ = pfVar2[1];
  }
  unique0x0000aa00 = (double)*param_3;
  (**(code **)(*param_1 + 0x1c))(auStack_14);
  uVar3 = FUN_004f30a0();
  uStack_18 = uVar3;
  if (param_1[1] == 0) {
    cocos2d::CCSize::CCSize((CCSize *)&local_28,0.0,0.0);
  }
  else {
    pfVar2 = (float *)(**(code **)(*(int *)param_1[1] + 0x14))();
    local_28 = *pfVar2;
    local_24 = pfVar2[1];
  }
  auStack_20 = (undefined1  [8])(double)param_3[1];
  iVar4 = (**(code **)(*param_1 + 0x1c))(&local_28);
  fVar1 = (float)(double)CONCAT44(auStack_20._0_4_,local_24) - *(float *)(iVar4 + 4);
  iVar4 = iVar6;
  if (0.0 <= fVar1) {
    iVar5 = 0;
    if (0 < param_1[0xb]) {
      do {
        iVar4 = iVar5;
        if (fVar1 <= unaff_EBX) break;
        iVar5 = iVar5 + 1;
        fVar1 = fVar1 - unaff_EBX;
        unaff_EBX = unaff_EBX - (float)_DAT_0052c1d8;
        iVar4 = iVar6;
      } while (iVar5 < param_1[0xb]);
    }
  }
  if ((((-1 < (longlong)auStack_20) && (-1 < iVar4)) && ((int)auStack_20._4_4_ < param_1[10])) &&
     (iVar4 < param_1[0xb])) {
    *param_2 = auStack_20._4_4_;
    param_2[1] = iVar4;
    return;
  }
  *param_2 = -1;
  param_2[1] = -1;
  return;
}



// ==== 00443c60  size=415  class=[Entity]  FUN_00443c60 ====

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



// ==== 00452880  size=351  class=[GameBoard]  FUN_00452880 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

CCPoint * __thiscall FUN_00452880(int *param_1,CCPoint *param_2,int *param_3,char param_4)

{
  float fVar1;
  float fVar2;
  float fVar3;
  int iVar4;
  float *pfVar5;
  undefined4 *puVar6;
  int *piVar7;
  undefined4 unaff_EBX;
  float10 fVar8;
  undefined4 local_5c;
  undefined4 local_58;
  undefined4 uStack_54;
  undefined1 local_38 [12];
  undefined1 auStack_2c [20];
  CCPoint aCStack_18 [20];
  
  cocos2d::CCPoint::CCPoint(param_2,0.0,_DAT_0052c254);
  if (-1 < *param_3) {
    piVar7 = param_3 + 1;
    if (((-1 < *piVar7) && (*param_3 < param_1[10])) && (*piVar7 < param_1[0xb])) {
      iVar4 = FUN_00454840();
      local_58 = SUB84((double)(*(float *)(iVar4 + 4) * (float)*piVar7),0);
      iVar4 = (**(code **)(*param_1 + 0x1c))(local_38);
      uStack_54 = SUB84((double)(*(float *)(iVar4 + 4) + (float)(double)CONCAT44(local_58,piVar7)),0
                       );
      pfVar5 = (float *)FUN_00454840();
      local_5c = SUB84((double)(*pfVar5 * (float)*param_3),0);
      local_58 = (undefined4)((ulonglong)(double)(*pfVar5 * (float)*param_3) >> 0x20);
      pfVar5 = (float *)(**(code **)(*param_1 + 0x1c))(auStack_2c);
      fVar1 = *pfVar5;
      pfVar5 = (float *)FUN_00454840();
      iVar4 = FUN_00454840();
      fVar2 = *(float *)(iVar4 + 4);
      fVar3 = (float)_DAT_0052c130;
      fVar8 = (float10)FUN_00454040();
      puVar6 = (undefined4 *)
               cocos2d::CCPoint::CCPoint
                         (aCStack_18,
                          *pfVar5 * (float)_DAT_0052c130 +
                          fVar1 + (float)(double)CONCAT44(local_5c,unaff_EBX),
                          (float)((float10)(fVar2 * fVar3 +
                                           (float)(double)CONCAT44(uStack_54,local_58)) - fVar8));
      *(undefined4 *)param_2 = *puVar6;
      *(undefined4 *)(param_2 + 4) = puVar6[1];
      if (param_4 != '\0') {
        puVar6 = (undefined4 *)FUN_00452600();
        *(undefined4 *)param_2 = *puVar6;
        *(undefined4 *)(param_2 + 4) = puVar6[1];
      }
    }
  }
  return param_2;
}



// ==== 00452b90  size=348  class=[GameBoard]  FUN_00452b90 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

int __thiscall FUN_00452b90(int param_1,undefined4 param_2,int param_3)

{
  int iVar1;
  float fVar2;
  char cVar3;
  CCDirector *pCVar4;
  float *pfVar5;
  int iVar6;
  int *piVar7;
  CCPoint *pCVar8;
  undefined4 uVar9;
  float local_34;
  uint local_30;
  int local_2c;
  float fStack_24;
  float local_20;
  float fStack_1c;
  float local_18;
  CCPoint local_14 [16];
  
  pCVar8 = (CCPoint *)&local_20;
  pCVar4 = cocos2d::CCDirector::sharedDirector();
  cocos2d::CCDirector::convertToScene(pCVar4,pCVar8);
  local_34 = _DAT_00519e84;
  local_2c = 0;
  local_30 = 0;
  iVar6 = 0;
  if (*(int *)(param_1 + 0x18) - *(int *)(param_1 + 0x14) >> 2 != 0) {
    do {
      iVar6 = *(int *)(*(int *)(param_1 + 0x14) + local_30 * 4);
      iVar1 = *(int *)(param_1 + 0x10);
      if ((((-1 < iVar6) && (iVar6 < *(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2)) &&
          (iVar6 = *(int *)(*(int *)(iVar1 + 0x40) + iVar6 * 4), iVar6 != 0)) && (param_3 != iVar6))
      {
        pCVar8 = local_14;
        uVar9 = param_2;
        pCVar4 = cocos2d::CCDirector::sharedDirector();
        cocos2d::CCDirector::convertToGL(pCVar4,pCVar8);
        if (((*(int *)(iVar6 + 0x1c) != 0) && (*(int *)(*(int *)(iVar6 + 0x1c) + 0x28) != 0)) &&
           (cVar3 = FUN_004435c0(uVar9), cVar3 != '\0')) {
          if (*(int *)(iVar6 + 0x1c) == 0) {
            piVar7 = (int *)0x0;
          }
          else {
            piVar7 = *(int **)(*(int *)(iVar6 + 0x1c) + 0x28);
          }
          pfVar5 = (float *)(**(code **)(*piVar7 + 0x44))();
          cocos2d::CCPoint::CCPoint((CCPoint *)&fStack_1c,*pfVar5 - fStack_24,pfVar5[1] - local_20);
          fVar2 = fStack_1c * fStack_1c + local_18 * local_18;
          if (fVar2 < local_34) {
            local_34 = fVar2;
            local_2c = iVar6;
          }
        }
      }
      local_30 = local_30 + 1;
      iVar6 = local_2c;
    } while (local_30 < (uint)(*(int *)(param_1 + 0x18) - *(int *)(param_1 + 0x14) >> 2));
  }
  return iVar6;
}



// ==== 004546b0  size=284  class=[GameBoard]  FUN_004546b0 ====

undefined4 __thiscall FUN_004546b0(int *param_1,undefined4 param_2)

{
  int iVar1;
  int iVar2;
  undefined4 uVar3;
  uint uVar4;
  undefined3 uVar5;
  undefined3 extraout_var;
  uint uVar6;
  undefined1 auStack_1c [4];
  CCSize local_18 [20];
  
  iVar1 = *param_1;
  uVar3 = cocos2d::CCSize::CCSize(local_18,0.0,0.0);
  uVar3 = (**(code **)(iVar1 + 0xc))(param_2,uVar3);
  if ((char)uVar3 != '\0') {
    uVar4 = (**(code **)(*param_1 + 0xc0))(1);
    if ((char)uVar4 == '\0') {
      uVar6 = 0;
      uVar4 = 0;
      if (param_1[6] - param_1[5] >> 2 != 0) {
        do {
          iVar1 = *(int *)(param_1[5] + uVar6 * 4);
          iVar2 = param_1[4];
          if (((-1 < iVar1) && (iVar1 < *(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2)) &&
             (iVar1 = *(int *)(*(int *)(iVar2 + 0x40) + iVar1 * 4), iVar1 != 0)) {
            iVar2 = *(int *)(iVar1 + 0x18);
            uVar3 = (**(code **)(*param_1 + 0x38))(auStack_1c,&stack0xffffffdc,1);
            (**(code **)(iVar2 + 0x10))(uVar3);
            (**(code **)(*(int *)(iVar1 + 0x18) + 0x28))();
          }
          uVar6 = uVar6 + 1;
          uVar4 = param_1[6] - param_1[5] >> 2;
        } while (uVar6 < uVar4);
      }
    }
    uVar5 = (undefined3)(uVar4 >> 8);
    if (param_1[1] != 0) {
      FUN_00452240((char)param_1[0x18] == '\0');
      uVar5 = extraout_var;
    }
    return CONCAT31(uVar5,1);
  }
  return uVar3;
}



// ==== 00443ae0  size=284  class=[Entity]  FUN_00443ae0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_00443ae0(int param_1,int param_2)

{
  int iVar1;
  CCDirector *this;
  int iVar2;
  uint uVar3;
  CCAction *pCVar4;
  CCNode *pCVar5;
  bool bVar6;
  CCPoint *pCVar7;
  CCPoint local_14 [8];
  undefined4 local_c;
  undefined4 local_8;
  
  if (*(int *)(param_1 + 8) == 0) {
    return;
  }
  local_c = *(undefined4 *)(param_2 + 0x18);
  local_8 = *(undefined4 *)(param_2 + 0x1c);
  pCVar7 = local_14;
  this = cocos2d::CCDirector::sharedDirector();
  cocos2d::CCDirector::convertToScene(this,pCVar7);
  iVar1 = *(int *)(param_1 + 8);
  if (*(int *)(param_1 + 0x1c) == 1) {
    bVar6 = false;
    if (*(char *)(iVar1 + 0x18d) != '\0') goto LAB_00443bc5;
    iVar2 = FUN_00443710();
    if (iVar2 != 0) {
      iVar2 = FUN_00443710();
      if ((((*(int **)(iVar2 + 0x1c) != (int *)0x0) &&
           (iVar2 = **(int **)(iVar2 + 0x1c), -1 < iVar2)) &&
          (iVar2 < DAT_0059f484 - DAT_0059f480 >> 2)) && (*(int *)(DAT_0059f480 + iVar2 * 4) != 0))
      {
        if (iVar1 == 0) {
          pCVar5 = (CCNode *)0x0;
        }
        else {
          pCVar5 = *(CCNode **)(iVar1 + 0x28);
        }
        uVar3 = cocos2d::CCNode::numberOfRunningActions(pCVar5);
        if (uVar3 == 0) {
          if (*(int *)(param_1 + 8) == 0) {
            pCVar5 = (CCNode *)0x0;
          }
          else {
            pCVar5 = *(CCNode **)(*(int *)(param_1 + 8) + 0x28);
          }
          pCVar4 = (CCAction *)FUN_004979a0(7,1,_DAT_00519e40);
          cocos2d::CCNode::runAction(pCVar5,pCVar4);
        }
      }
    }
    *(undefined1 *)(iVar1 + 0x18d) = 1;
  }
  bVar6 = *(char *)(iVar1 + 0x18d) == '\0';
LAB_00443bc5:
  if (!bVar6) {
    if (*(int *)(param_1 + 8) != 0) {
      (**(code **)(**(int **)(*(int *)(param_1 + 8) + 0x28) + 0x48))(local_14);
      return;
    }
    (**(code **)(iRam00000000 + 0x48))(local_14);
  }
  return;
}



// ==== 004530a0  size=234  class=[GameBoard]  FUN_004530a0 ====

undefined4 __thiscall FUN_004530a0(int *param_1,int param_2,undefined4 param_3)

{
  int iVar1;
  char cVar2;
  uint uVar3;
  int *piVar4;
  uint uVar5;
  
  iVar1 = param_1[4];
  if ((-1 < param_2) && (param_2 < *(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2)) {
    iVar1 = *(int *)(*(int *)(iVar1 + 0x40) + param_2 * 4);
    if (iVar1 != 0) {
      cVar2 = (**(code **)(*param_1 + 0x60))(1);
      if (cVar2 != '\0') {
        uVar3 = param_1[6] - param_1[5] >> 2;
        uVar5 = 0;
        if (uVar3 != 0) {
          piVar4 = (int *)param_1[5];
          do {
            if (*piVar4 == param_2) {
              if (-1 < (int)uVar5) {
                uVar3 = FUN_00454600();
                if (uVar5 == uVar3) goto LAB_0045316e;
                cVar2 = (**(code **)(*param_1 + 0x80))(param_2);
                if (cVar2 != '\0') {
                  cVar2 = (**(code **)(*param_1 + 0x74))(param_2,param_3);
                  if (cVar2 != '\0') goto LAB_0045316e;
                }
                return 0;
              }
              break;
            }
            uVar5 = uVar5 + 1;
            piVar4 = piVar4 + 1;
          } while (uVar5 < uVar3);
        }
        piVar4 = *(int **)(iVar1 + 0x44);
        if (piVar4 == (int *)0x0) {
          (**(code **)(*param_1 + 0x74))(param_2,param_3);
        }
        else {
          (**(code **)(*piVar4 + 0x9c))(param_2,param_1);
        }
LAB_0045316e:
        (**(code **)(*param_1 + 0xb4))(param_2,param_3);
        return 1;
      }
    }
  }
  return 0;
}



// ==== 004541b0  size=172  class=[GameBoard]  FUN_004541b0 ====

undefined1 __thiscall FUN_004541b0(int *param_1,int param_2,int *param_3,undefined4 param_4)

{
  int iVar1;
  int iVar2;
  char cVar3;
  
  if (param_3 != (int *)0x0) {
    cVar3 = (**(code **)(*param_3 + 0x60))(1);
    if (cVar3 != '\0') {
      cVar3 = (**(code **)(*param_3 + 0x8c))(param_2,param_4);
      if (cVar3 == '\0') {
        return 0;
      }
      (**(code **)(*param_1 + 0x80))(param_2);
      (**(code **)(*param_3 + 0x74))(param_2,param_4);
      (**(code **)(*param_1 + 0xb0))(param_2,param_3);
      (**(code **)(*param_3 + 0xac))(param_2,param_1);
      iVar1 = param_1[4];
      if (((-1 < param_2) && (param_2 < *(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2)) &&
         (iVar2 = *(int *)(*(int *)(iVar1 + 0x40) + param_2 * 4), iVar2 != 0)) {
        *(undefined4 *)(iVar2 + 0x5c) = *(undefined4 *)(iVar1 + 0xa80);
      }
      return 1;
    }
  }
  return 0;
}



// ==== 00478810  size=161  class=[GameBoard]  FUN_00478810 ====

bool __thiscall FUN_00478810(int param_1,int param_2,undefined4 param_3)

{
  char cVar1;
  undefined1 uVar2;
  int iVar3;
  
  cVar1 = FUN_00452fc0(param_2,param_3);
  if ((((cVar1 != '\0') && (iVar3 = *(int *)(param_1 + 0x10), -1 < param_2)) &&
      (param_2 < *(int *)(iVar3 + 0x44) - *(int *)(iVar3 + 0x40) >> 2)) &&
     (iVar3 = *(int *)(*(int *)(iVar3 + 0x40) + param_2 * 4), iVar3 != 0)) {
    switch(*(undefined4 *)(iVar3 + 0x30)) {
    case 1:
      iVar3 = FUN_0043a940(*(undefined4 *)(iVar3 + 0x28));
      if (*(int *)(iVar3 + 0x1f0) != -1) {
        return true;
      }
      uVar2 = FUN_00445610();
      return (bool)uVar2;
    case 2:
    case 3:
    case 4:
    case 5:
      cVar1 = FUN_00445430();
      return cVar1 != '\0';
    case 9:
      return true;
    }
  }
  return false;
}



// ==== 00443470  size=126  class=[Entity]  FUN_00443470 ====

void __fastcall FUN_00443470(uint param_1)

{
  void *pvVar1;
  undefined4 uVar2;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004f792c;
  local_10 = *unaff_FS_OFFSET;
  *unaff_FS_OFFSET = (int)&local_10;
  pvVar1 = operator_new(400);
  local_8 = 0;
  if (pvVar1 != (void *)0x0) {
    uVar2 = FUN_0043de30(-(uint)(param_1 != 0x18) & param_1);
    *(undefined4 *)(param_1 + 4) = uVar2;
    *unaff_FS_OFFSET = local_10;
    return;
  }
  *(undefined4 *)(param_1 + 4) = 0;
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 00477c90  size=113  class=[GameBoard]  FUN_00477c90 ====

void __fastcall FUN_00477c90(int param_1)

{
  void *pvVar1;
  undefined4 uVar2;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fdc5c;
  local_10 = *unaff_FS_OFFSET;
  *unaff_FS_OFFSET = (int)&local_10;
  pvVar1 = operator_new(0xa8);
  local_8 = 0;
  if (pvVar1 != (void *)0x0) {
    uVar2 = FUN_00475780(pvVar1,param_1);
    *(undefined4 *)(param_1 + 4) = uVar2;
    *unaff_FS_OFFSET = local_10;
    return;
  }
  *(undefined4 *)(param_1 + 4) = 0;
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 004775c0  size=109  class=[GameBoard]  FUN_004775c0 ====

undefined4 * __thiscall FUN_004775c0(undefined4 *param_1,byte param_2)

{
  uint uVar1;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  puStack_c = &LAB_004f63d8;
  local_10 = *unaff_FS_OFFSET;
  uVar1 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  *param_1 = &PTR_FUN_005211d4;
  local_8 = 0;
  FUN_004547d0(uVar1);
  local_8 = 0xffffffff;
  FUN_004523e0();
  if ((param_2 & 1) != 0) {
    operator_delete(param_1);
  }
  *unaff_FS_OFFSET = local_10;
  return param_1;
}



// ==== 00453270  size=109  class=[GameBoard]  FUN_00453270 ====

int * __thiscall FUN_00453270(int param_1,int *param_2,int param_3)

{
  int iVar1;
  uint uVar2;
  uint uVar3;
  int *piVar4;
  
  piVar4 = *(int **)(param_1 + 0x14);
  uVar3 = *(int *)(param_1 + 0x18) - (int)piVar4 >> 2;
  uVar2 = 0;
  if (uVar3 != 0) {
    do {
      if (*piVar4 == param_3) {
        *param_2 = -1;
        param_2[1] = -1;
        if ((-1 < (int)uVar2) && ((int)uVar2 < (int)uVar3)) {
          iVar1 = *(int *)(param_1 + 0x28);
          *param_2 = (int)uVar2 % iVar1;
          param_2[1] = (int)uVar2 / iVar1;
        }
        return param_2;
      }
      uVar2 = uVar2 + 1;
      piVar4 = piVar4 + 1;
    } while (uVar2 < uVar3);
  }
  *param_2 = -1;
  param_2[1] = -1;
  return param_2;
}



// ==== 00452db0  size=107  class=[GameBoard]  FUN_00452db0 ====

void __thiscall FUN_00452db0(int *param_1,undefined4 param_2,int *param_3)

{
  int iVar1;
  int iVar2;
  char cVar3;
  
  cVar3 = (**(code **)(*param_1 + 0xc0))(0);
  if (cVar3 != '\0') {
    FUN_00452cf0(param_3[1]);
    return;
  }
  iVar1 = *param_3;
  if ((((-1 < iVar1) && (iVar2 = param_3[1], -1 < iVar2)) && (iVar1 < param_1[10])) &&
     (iVar2 < param_1[0xb])) {
    FUN_00452cf0(param_1[10] * iVar2 + iVar1);
    return;
  }
  FUN_00452cf0(0xffffffff);
  return;
}



// ==== 00453200  size=106  class=[GameBoard]  FUN_00453200 ====

void __thiscall FUN_00453200(int *param_1,int *param_2)

{
  int iVar1;
  int iVar2;
  char cVar3;
  
  cVar3 = (**(code **)(*param_1 + 0xc0))(0);
  if (cVar3 != '\0') {
    (**(code **)(*param_1 + 0x58))(param_2[1]);
    return;
  }
  iVar1 = *param_2;
  if ((((-1 < iVar1) && (iVar2 = param_2[1], -1 < iVar2)) && (iVar1 < param_1[10])) &&
     (iVar2 < param_1[0xb])) {
    (**(code **)(*param_1 + 0x58))(param_1[10] * iVar2 + iVar1);
    return;
  }
  (**(code **)(*param_1 + 0x58))(0xffffffff);
  return;
}



// ==== 004547d0  size=105  class=[GameBoard]  FUN_004547d0 ====

void __fastcall FUN_004547d0(int param_1)

{
  int iVar1;
  int iVar2;
  uint uVar3;
  
  uVar3 = 0;
  if (*(int *)(param_1 + 0x18) - *(int *)(param_1 + 0x14) >> 2 != 0) {
    do {
      iVar1 = *(int *)(*(int *)(param_1 + 0x14) + uVar3 * 4);
      iVar2 = *(int *)(param_1 + 0x10);
      if (((-1 < iVar1) && (iVar1 < *(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2)) &&
         (iVar1 = *(int *)(*(int *)(iVar2 + 0x40) + iVar1 * 4), iVar1 != 0)) {
        (**(code **)(*(int *)(iVar1 + 0x18) + 0x14))();
      }
      uVar3 = uVar3 + 1;
    } while (uVar3 < (uint)(*(int *)(param_1 + 0x18) - *(int *)(param_1 + 0x14) >> 2));
  }
  if (*(undefined4 **)(param_1 + 4) != (undefined4 *)0x0) {
    (**(code **)**(undefined4 **)(param_1 + 4))(1);
  }
  *(undefined4 *)(param_1 + 4) = 0;
  return;
}



// ==== 00452e80  size=103  class=[GameBoard]  FUN_00452e80 ====

uint __thiscall FUN_00452e80(int *param_1,int *param_2)

{
  uint uVar1;
  int iVar2;
  uint uVar3;
  
  uVar1 = (**(code **)(*param_1 + 0x60))(param_2[1] - *param_2 >> 2);
  if ((char)uVar1 == '\0') {
    return uVar1;
  }
  iVar2 = *param_2;
  uVar1 = 0;
  if (param_2[1] - iVar2 >> 2 != 0) {
    do {
      uVar3 = (**(code **)(*param_1 + 0x70))(*(undefined4 *)(iVar2 + uVar1 * 4));
      if ((char)uVar3 == '\0') {
        return uVar3 & 0xffffff00;
      }
      iVar2 = *param_2;
      uVar1 = uVar1 + 1;
    } while (uVar1 < (uint)(param_2[1] - iVar2 >> 2));
  }
  return CONCAT31((int3)((uint)iVar2 >> 8),1);
}



// ==== 00454150  size=88  class=[GameBoard]  FUN_00454150 ====

uint __thiscall FUN_00454150(int *param_1,undefined4 param_2,int *param_3)

{
  uint in_EAX;
  uint uVar1;
  undefined1 local_c [8];
  
  if (param_3 != (int *)0x0) {
    in_EAX = (**(code **)(*param_3 + 0x60))(1);
    if ((char)in_EAX != '\0') {
      in_EAX = (**(code **)(*param_3 + 0x40))(local_c);
      if ((char)in_EAX != '\0') {
        uVar1 = (**(code **)(*param_1 + 0x9c))(param_2,param_3,local_c);
        return uVar1;
      }
    }
  }
  return in_EAX & 0xffffff00;
}



// ==== 0043d420  size=86  class=[GameBoard]  FUN_0043d420 ====

undefined4 __thiscall FUN_0043d420(int *param_1,undefined4 param_2,undefined4 param_3)

{
  char cVar1;
  
  if (param_1[1] != 0) {
    (**(code **)(*param_1 + 0x14))();
  }
  (**(code **)(*param_1 + 4))();
  cVar1 = (**(code **)(*(int *)param_1[1] + 4))(param_2,param_3);
  if (cVar1 == '\0') {
    if ((undefined4 *)param_1[1] != (undefined4 *)0x0) {
      (*(code *)**(undefined4 **)param_1[1])(1);
    }
    param_1[1] = 0;
    return 0;
  }
  return 1;
}



// ==== 004529e0  size=86  class=[GameBoard]  FUN_004529e0 ====

undefined4 * __thiscall FUN_004529e0(int *param_1,undefined4 *param_2,undefined4 *param_3)

{
  int iVar1;
  char cVar2;
  undefined4 uVar3;
  undefined1 local_c [8];
  
  cVar2 = (**(code **)(*param_1 + 0x30))(param_3);
  if (cVar2 == '\0') {
    *param_2 = *param_3;
    param_2[1] = param_3[1];
    return param_2;
  }
  iVar1 = *param_1;
  uVar3 = (**(code **)(iVar1 + 0x34))(local_c,param_3,1);
  (**(code **)(iVar1 + 0x38))(param_2,uVar3);
  return param_2;
}



// ==== 00443c00  size=85  class=[Entity]  FUN_00443c00 ====

void __thiscall FUN_00443c00(int *param_1,undefined4 param_2,undefined4 param_3)

{
  if (((DAT_0059edbc != 0) && (param_1[3] != 0)) && (param_1[2] != 0)) {
    (**(code **)(*param_1 + 0x10))(param_2,param_3);
    FUN_00443e00(param_1 + -5,&stack0xffffffe8);
  }
  return;
}



// ==== 00452a40  size=84  class=[GameBoard]  FUN_00452a40 ====

undefined4 __thiscall FUN_00452a40(int *param_1,int *param_2)

{
  char cVar1;
  uint uVar2;
  uint uVar3;
  int iVar4;
  int iVar5;
  
  cVar1 = (**(code **)(*param_1 + 0x60))(1);
  if (cVar1 != '\0') {
    uVar2 = FUN_00452aa0();
    if ((-1 < (int)uVar2) && (uVar3 = param_1[6] - param_1[5] >> 2, uVar2 < uVar3)) {
      iVar4 = -1;
      iVar5 = -1;
      if ((int)uVar2 < (int)uVar3) {
        iVar5 = (int)uVar2 / param_1[10];
        iVar4 = (int)uVar2 % param_1[10];
      }
      param_2[1] = iVar5;
      *param_2 = iVar4;
      return 1;
    }
  }
  return 0;
}



// ==== 00452e20  size=84  class=[GameBoard]  FUN_00452e20 ====

int __thiscall FUN_00452e20(int *param_1,int param_2)

{
  int iVar1;
  uint uVar2;
  uint uVar3;
  int *piVar4;
  
  iVar1 = (**(code **)(*param_1 + 0x60))(1);
  if ((char)iVar1 == '\0') {
    return iVar1;
  }
  uVar3 = 0;
  uVar2 = param_1[6] - param_1[5] >> 2;
  if (uVar2 != 0) {
    piVar4 = (int *)param_1[5];
    do {
      if (*piVar4 == param_2) {
        return (uint)(uint3)(param_1[6] - param_1[5] >> 10) << 8;
      }
      uVar3 = uVar3 + 1;
      piVar4 = piVar4 + 1;
    } while (uVar3 < uVar2);
  }
  iVar1 = (**(code **)(*param_1 + 0x70))(param_2);
  return iVar1;
}



// ==== 004524c0  size=77  class=[GameBoard]  FUN_004524c0 ====

undefined4 __thiscall FUN_004524c0(int param_1,undefined4 param_2,undefined4 param_3)

{
  int *piVar1;
  uint uVar2;
  
  *(undefined4 *)(param_1 + 0x28) = param_2;
  piVar1 = (int *)(param_1 + 0x14);
  *(undefined4 *)(param_1 + 0x2c) = param_3;
  *(undefined4 *)(param_1 + 0x24) = 0;
  FUN_0049b000();
  uVar2 = 0;
  if (*(int *)(param_1 + 0x18) - *piVar1 >> 2 != 0) {
    do {
      *(undefined4 *)(*piVar1 + uVar2 * 4) = 0xffffffff;
      uVar2 = uVar2 + 1;
    } while (uVar2 < (uint)(*(int *)(param_1 + 0x18) - *piVar1 >> 2));
  }
  return CONCAT31((int3)(uVar2 >> 8),1);
}



// ==== 00452f70  size=72  class=[GameBoard]  FUN_00452f70 ====

void __thiscall FUN_00452f70(int *param_1,undefined4 param_2,undefined4 param_3)

{
  int iVar1;
  char cVar2;
  undefined4 uVar3;
  undefined1 local_c [8];
  
  cVar2 = (**(code **)(*param_1 + 0x30))(param_3);
  if (cVar2 == '\0') {
    return;
  }
  iVar1 = *param_1;
  uVar3 = (**(code **)(iVar1 + 0x34))(local_c,param_3);
  (**(code **)(iVar1 + 0x8c))(param_2,uVar3);
  return;
}



// ==== 00453050  size=72  class=[GameBoard]  FUN_00453050 ====

void __thiscall FUN_00453050(int *param_1,undefined4 param_2,undefined4 param_3)

{
  int iVar1;
  char cVar2;
  undefined4 uVar3;
  undefined1 local_c [8];
  
  cVar2 = (**(code **)(*param_1 + 0x30))(param_3);
  if (cVar2 == '\0') {
    return;
  }
  iVar1 = *param_1;
  uVar3 = (**(code **)(iVar1 + 0x34))(local_c,param_3);
  (**(code **)(iVar1 + 0x94))(param_2,uVar3);
  return;
}



// ==== 00452ef0  size=69  class=[GameBoard]  FUN_00452ef0 ====

int __thiscall FUN_00452ef0(int *param_1,int param_2)

{
  uint uVar1;
  int iVar2;
  uint uVar3;
  int *piVar4;
  
  uVar1 = param_1[6] - param_1[5] >> 2;
  uVar3 = 0;
  if (uVar1 != 0) {
    piVar4 = (int *)param_1[5];
    do {
      if (*piVar4 == param_2) {
        iVar2 = (**(code **)(*param_1 + 0x84))(uVar3);
        return iVar2;
      }
      uVar3 = uVar3 + 1;
      piVar4 = piVar4 + 1;
    } while (uVar3 < uVar1);
  }
  return (uint)(uint3)(param_1[6] - param_1[5] >> 10) << 8;
}



// ==== 004434f0  size=68  class=[Entity]  FUN_004434f0 ====

void __thiscall FUN_004434f0(int param_1,undefined4 param_2)

{
  int *piVar1;
  int iVar2;
  int *piVar3;
  
  if (((*(int *)(param_1 + 4) != 0) &&
      (piVar1 = *(int **)(*(int *)(param_1 + 4) + 0x28), piVar1 != (int *)0x0)) &&
     (iVar2 = (**(code **)(*piVar1 + 0x9c))(), iVar2 != 0)) {
    piVar3 = (int *)(**(code **)(*piVar1 + 0x9c))();
    (**(code **)(*piVar3 + 0xfc))(piVar1,param_2);
  }
  return;
}



// ==== 00453190  size=63  class=[GameBoard]  FUN_00453190 ====

undefined4 __thiscall FUN_00453190(int *param_1,undefined4 param_2)

{
  int iVar1;
  int iVar2;
  
  if (param_1[4] != 0) {
    iVar2 = (**(code **)(*param_1 + 0x58))(param_2);
    iVar1 = param_1[4];
    if ((-1 < iVar2) && (iVar2 < *(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2)) {
      return *(undefined4 *)(*(int *)(iVar1 + 0x40) + iVar2 * 4);
    }
  }
  return 0;
}



// ==== 0043d4b0  size=58  class=[GameBoard]  FUN_0043d4b0 ====

CCPoint * __thiscall FUN_0043d4b0(int param_1,CCPoint *param_2)

{
  if (*(int *)(param_1 + 4) != 0) {
    (**(code **)(**(int **)(param_1 + 4) + 0xc))(param_2);
    return param_2;
  }
  cocos2d::CCPoint::CCPoint(param_2,0.0,0.0);
  return param_2;
}



// ==== 0043d4f0  size=58  class=[GameBoard]  FUN_0043d4f0 ====

CCSize * __thiscall FUN_0043d4f0(int param_1,CCSize *param_2)

{
  if (*(int *)(param_1 + 4) != 0) {
    (**(code **)(**(int **)(param_1 + 4) + 0x10))(param_2);
    return param_2;
  }
  cocos2d::CCSize::CCSize(param_2,0.0,0.0);
  return param_2;
}



// ==== 00452690  size=55  class=[GameBoard]  FUN_00452690 ====

undefined4 __thiscall FUN_00452690(int *param_1,undefined4 param_2)

{
  int local_c;
  int local_8;
  
  if (*(char *)((int)param_1 + 0x61) == '\0') {
    (**(code **)(*param_1 + 0x34))(&local_c,param_2);
    if ((-1 < local_c) && (-1 < local_8)) {
      return 1;
    }
  }
  return 0;
}



// ==== 004532e0  size=54  class=[GameBoard]  FUN_004532e0 ====

bool __thiscall FUN_004532e0(int *param_1,int param_2)

{
  char cVar1;
  
  cVar1 = (**(code **)(*param_1 + 0xc0))(0);
  if (cVar1 != '\0') {
    return true;
  }
  return param_1[9] + param_2 <= param_1[0xb] * param_1[10];
}



// ==== 0043d3e0  size=53  class=[Entity]  FUN_0043d3e0 ====

void __thiscall FUN_0043d3e0(int *param_1,undefined4 param_2)

{
  int iVar1;
  undefined4 uVar2;
  CCSize local_10 [12];
  
  iVar1 = *param_1;
  uVar2 = cocos2d::CCSize::CCSize(local_10,0.0,0.0);
  (**(code **)(iVar1 + 0xc))(param_2,uVar2);
  return;
}



// ==== 00452f40  size=48  class=[GameBoard]  FUN_00452f40 ====

undefined4 __thiscall FUN_00452f40(int param_1,int param_2)

{
  if ((-1 < param_2) && (param_2 < *(int *)(param_1 + 0x18) - *(int *)(param_1 + 0x14) >> 2)) {
    *(undefined4 *)(*(int *)(param_1 + 0x14) + param_2 * 4) = 0xffffffff;
    *(int *)(param_1 + 0x24) = *(int *)(param_1 + 0x24) + -1;
    return 1;
  }
  return 0;
}



// ==== 004531d0  size=40  class=[GameBoard]  FUN_004531d0 ====

undefined4 __thiscall FUN_004531d0(int param_1,int param_2)

{
  if ((-1 < param_2) && (param_2 < *(int *)(param_1 + 0x18) - *(int *)(param_1 + 0x14) >> 2)) {
    return *(undefined4 *)(*(int *)(param_1 + 0x14) + param_2 * 4);
  }
  return 0xffffffff;
}



// ==== 00443540  size=38  class=[Entity]  FUN_00443540 ====

void __fastcall FUN_00443540(int *param_1)

{
  undefined4 uVar1;
  
  if (param_1[0xb] != 0) {
    uVar1 = (**(code **)(*(int *)param_1[0xb] + 0xa8))(param_1 + 0xc);
    (**(code **)(*param_1 + 0x24))(uVar1);
  }
  return;
}



// ==== 00443210  size=34  class=[Entity]  FUN_00443210 ====

void * __thiscall FUN_00443210(void *param_1,byte param_2)

{
  FUN_00443240();
  if ((param_2 & 1) != 0) {
    operator_delete(param_1);
  }
  return param_1;
}



// ==== 0042a720  size=34  class=[CandidateAction]  FUN_0042a720 ====

void * __thiscall FUN_0042a720(void *param_1,byte param_2)

{
  FUN_0042a750();
  if ((param_2 & 1) != 0) {
    operator_delete(param_1);
  }
  return param_1;
}



// ==== 00452d90  size=29  class=[GameBoard]  FUN_00452d90 ====

void FUN_00452d90(void)

{
  undefined4 uVar1;
  
  uVar1 = FUN_00452aa0();
  FUN_00452cf0(uVar1);
  return;
}



// ==== 0043d480  size=27  class=[Entity]  FUN_0043d480 ====

void __fastcall FUN_0043d480(int param_1)

{
  if (*(undefined4 **)(param_1 + 4) != (undefined4 *)0x0) {
    (**(code **)**(undefined4 **)(param_1 + 4))(1);
  }
  *(undefined4 *)(param_1 + 4) = 0;
  return;
}



// ==== 00482b20  size=1  class=[GameBoard]  FUN_00482b20 ====

void FUN_00482b20(void)

{
  return;
}



