// ==== 00431590  FUN_00431590  size=157 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

float10 FUN_00431590(void)

{
  int iVar1;
  undefined4 uVar2;
  char cVar3;
  int iVar4;
  int unaff_EDI;
  undefined4 local_8;
  
  iVar4 = *(int *)(unaff_EDI + 0x1c);
  iVar1 = *(int *)(unaff_EDI + 0x14);
  local_8 = _DAT_00519e90;
  if (((-1 < iVar4) && (iVar4 < *(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2)) &&
     (iVar4 = *(int *)(*(int *)(iVar1 + 0x40) + iVar4 * 4), iVar4 != 0)) {
    uVar2 = *(undefined4 *)(iVar4 + 0x28);
    iVar4 = FUN_0043a940(uVar2);
    if (iVar4 != 0) {
      iVar4 = FUN_0043a940(uVar2);
      iVar4 = *(int *)(iVar4 + 0x204);
      if (iVar4 == 0) {
        return (float10)_DAT_00519e90;
      }
      if (*(char *)(iVar4 + 0x73) != '\0') {
        return (float10)_DAT_0052c250;
      }
      if (0 < *(int *)(iVar4 + 0x18)) {
        cVar3 = FUN_00435c60();
        if (cVar3 != '\0') {
          return (float10)1.0;
        }
        local_8 = _DAT_00519e50;
      }
    }
  }
  return (float10)local_8;
}



// ==== 00431a00  FUN_00431a00  size=1166 ====

/* WARNING: Removing unreachable block (ram,0x00431d2c) */
/* WARNING: Removing unreachable block (ram,0x00431d32) */
/* WARNING: Removing unreachable block (ram,0x00431d3c) */
/* WARNING: Removing unreachable block (ram,0x00431e2e) */
/* WARNING: Removing unreachable block (ram,0x00431e34) */
/* WARNING: Removing unreachable block (ram,0x00431e63) */
/* WARNING: Removing unreachable block (ram,0x00431e70) */
/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_00431a00(int param_1,int param_2,undefined4 param_3)

{
  char cVar1;
  uint uVar2;
  int iVar3;
  undefined4 uVar4;
  float *pfVar5;
  CCSprite *pCVar6;
  int iVar7;
  int *piVar8;
  int *piVar9;
  int *unaff_FS_OFFSET;
  undefined4 uVar10;
  float local_24;
  float local_20;
  CCPoint local_1c [4];
  float local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_00503328;
  local_10 = *unaff_FS_OFFSET;
  uVar2 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  if ((param_2 != 0) &&
     (cVar1 = (**(code **)(*(int *)(param_2 + 0x18) + 0x18))(uVar2), cVar1 != '\0')) {
    uVar4 = *(undefined4 *)(param_2 + 0x28);
    iVar3 = FUN_0043a940(uVar4);
    if (*(int *)(iVar3 + 0x204) != 0) {
      if ((*(int *)(param_2 + 0x24) == *(int *)(param_1 + 0x1c)) &&
         (iVar3 = FUN_0043a940(uVar4), 0.0 < *(float *)(*(int *)(iVar3 + 0x204) + 0x40))) {
        iVar3 = *(int *)(param_2 + 0x1c);
        if (iVar3 == 0) {
          piVar8 = (int *)0x0;
          piVar9 = (int *)0x0;
        }
        else {
          piVar8 = *(int **)(iVar3 + 0x28);
          piVar9 = *(int **)(iVar3 + 0x28);
        }
        uVar10 = 0;
        (**(code **)(*piVar8 + 0x10))(param_3,0);
        uVar4 = (**(code **)(*piVar9 + 0x44))();
        FUN_00434ff0(uVar4,param_3,uVar10);
        *unaff_FS_OFFSET = local_10;
        return;
      }
      if (*(int *)(param_2 + 0x1c) == 0) {
        piVar8 = (int *)0x0;
      }
      else {
        piVar8 = *(int **)(*(int *)(param_2 + 0x1c) + 0x28);
      }
      pfVar5 = (float *)(**(code **)(*piVar8 + 0x44))();
      local_24 = *pfVar5;
      local_20 = pfVar5[1];
      local_8 = 0;
      pCVar6 = cocos2d::CCSprite::spriteWithFile("HealingCross.png");
      cocos2d::CCObject::retain((CCObject *)pCVar6);
      local_18 = local_20 - (float)_DAT_0052c4d0;
      iVar3 = *(int *)pCVar6;
      uVar4 = cocos2d::CCPoint::CCPoint(local_1c,local_24,local_18);
      (**(code **)(iVar3 + 0x48))(uVar4);
      (**(code **)(*(int *)(pCVar6 + 0x108) + 0xc))(0);
      if (DAT_0059edbc != (int *)0x0) {
        FUN_00484f90(pCVar6);
      }
      FUN_00436550();
      if (DAT_0059edbc != (int *)0x0) {
        if (*(int *)(param_2 + 0x1c) == 0) {
          piVar8 = (int *)0x0;
        }
        else {
          piVar8 = *(int **)(*(int *)(param_2 + 0x1c) + 0x28);
        }
        iVar3 = *DAT_0059edbc;
        iVar7 = (**(code **)(*piVar8 + 0x10))();
        (**(code **)(iVar3 + 0xec))(pCVar6,iVar7 + 1);
      }
      pCVar6 = cocos2d::CCSprite::spriteWithFile("HealingCross.png");
      cocos2d::CCObject::retain((CCObject *)pCVar6);
      iVar3 = *(int *)pCVar6;
      local_18 = local_24 - (float)_DAT_0052c148;
      uVar4 = cocos2d::CCPoint::CCPoint(local_1c,local_18,local_20);
      (**(code **)(iVar3 + 0x48))(uVar4);
      (**(code **)(*(int *)(pCVar6 + 0x108) + 0xc))(0);
      if (DAT_0059edbc != (int *)0x0) {
        FUN_00484f90(pCVar6);
      }
      FUN_00436550();
      if (DAT_0059edbc != (int *)0x0) {
        if (*(int *)(param_2 + 0x1c) == 0) {
          piVar8 = (int *)0x0;
        }
        else {
          piVar8 = *(int **)(*(int *)(param_2 + 0x1c) + 0x28);
        }
        iVar3 = *DAT_0059edbc;
        iVar7 = (**(code **)(*piVar8 + 0x10))();
        (**(code **)(iVar3 + 0xec))(pCVar6,iVar7 + 1);
      }
      pCVar6 = cocos2d::CCSprite::spriteWithFile("HealingCross.png");
      cocos2d::CCObject::retain((CCObject *)pCVar6);
      iVar3 = *(int *)pCVar6;
      local_18 = local_24 + (float)_DAT_0052c148;
      uVar4 = cocos2d::CCPoint::CCPoint
                        ((CCPoint *)&local_24,local_18,local_20 + (float)_DAT_0052c4d0);
      (**(code **)(iVar3 + 0x48))(uVar4);
      (**(code **)(*(int *)(pCVar6 + 0x108) + 0xc))(0);
      if (DAT_0059edbc != (int *)0x0) {
        FUN_00484f90(pCVar6);
      }
      FUN_00436550();
      if (DAT_0059edbc != (int *)0x0) {
        if (*(int *)(param_2 + 0x1c) == 0) {
          piVar8 = (int *)0x0;
        }
        else {
          piVar8 = *(int **)(*(int *)(param_2 + 0x1c) + 0x28);
        }
        iVar3 = *DAT_0059edbc;
        iVar7 = (**(code **)(*piVar8 + 0x10))();
        (**(code **)(iVar3 + 0xec))(pCVar6,iVar7 + 1);
      }
    }
  }
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 00435c60  FUN_00435c60  size=166 ====

undefined4 FUN_00435c60(void)

{
  int in_EAX;
  int iVar1;
  int iVar2;
  uint uVar3;
  uint uVar4;
  int iVar5;
  int *piVar6;
  int local_8;
  
  iVar2 = *(int *)(in_EAX + 0x1c);
  iVar1 = *(int *)(in_EAX + 0x14);
  if ((iVar2 < 0) || (*(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2 <= iVar2)) {
    local_8 = 0;
  }
  else {
    local_8 = *(int *)(*(int *)(iVar1 + 0x40) + iVar2 * 4);
  }
  iVar1 = FUN_0043a940(*(undefined4 *)(local_8 + 0x28));
  if (-1 < iVar2) {
    piVar6 = *(int **)(in_EAX + 0x50);
    uVar3 = *(int *)(in_EAX + 0x54) - (int)piVar6 >> 2;
    uVar4 = 0;
    if (uVar3 != 0) {
      do {
        iVar5 = *piVar6;
        if ((iVar5 != 0) && (*(int *)(iVar5 + 4) == iVar2)) goto LAB_00435cd5;
        uVar4 = uVar4 + 1;
        piVar6 = piVar6 + 1;
      } while (uVar4 < uVar3);
    }
  }
  iVar5 = 0;
LAB_00435cd5:
  if (((*(int *)(iVar1 + 0x204) != 0) && (iVar5 != 0)) &&
     ((iVar2 = FUN_004492a0(9,iVar5,0), iVar2 == 10 || (iVar2 == 0x27)))) {
    return 1;
  }
  return 0;
}



// ==== 00435df0  FUN_00435df0  size=183 ====

undefined4 FUN_00435df0(void)

{
  int iVar1;
  int iVar2;
  char cVar3;
  int iVar4;
  uint uVar5;
  int unaff_EDI;
  
  iVar4 = *(int *)(unaff_EDI + 0x1c);
  iVar1 = *(int *)(unaff_EDI + 0x14);
  if ((-1 < iVar4) && (iVar4 < *(int *)(iVar1 + 0x44) - *(int *)(iVar1 + 0x40) >> 2)) {
    iVar4 = *(int *)(*(int *)(iVar1 + 0x40) + iVar4 * 4);
    if (iVar4 != 0) {
      iVar4 = FUN_0043a940(*(undefined4 *)(iVar4 + 0x28));
      if (*(char *)(*(int *)(iVar4 + 0x204) + 0x74) != '\0') {
        iVar4 = *(int *)(unaff_EDI + 0x50);
        uVar5 = 0;
        if (*(int *)(unaff_EDI + 0x54) - iVar4 >> 2 != 0) {
          do {
            iVar4 = *(int *)(iVar4 + uVar5 * 4);
            if (iVar4 != 0) {
              iVar1 = *(int *)(iVar4 + 4);
              iVar2 = *(int *)(unaff_EDI + 0x14);
              if ((((-1 < iVar1) && (iVar1 < *(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2))
                  && (*(int *)(*(int *)(iVar2 + 0x40) + iVar1 * 4) != 0)) &&
                 (((*(int *)(iVar4 + 0xc) == 9 || (*(int *)(iVar4 + 0xc) == 10)) &&
                  ((*(int *)(iVar4 + 8) == 2 &&
                   (cVar3 = FUN_0044e610(*(undefined4 *)(iVar4 + 0x10)), cVar3 != '\0')))))) {
                return 1;
              }
            }
            iVar4 = *(int *)(unaff_EDI + 0x50);
            uVar5 = uVar5 + 1;
          } while (uVar5 < (uint)(*(int *)(unaff_EDI + 0x54) - iVar4 >> 2));
        }
        return 0;
      }
    }
  }
  return 0;
}



// ==== 00435eb0  FUN_00435eb0  size=187 ====

undefined4 FUN_00435eb0(void)

{
  int iVar1;
  int iVar2;
  int iVar3;
  char cVar4;
  int iVar5;
  uint uVar6;
  int unaff_EDI;
  
  iVar1 = *(int *)(unaff_EDI + 0x1c);
  iVar5 = *(int *)(unaff_EDI + 0x14);
  if ((-1 < iVar1) && (iVar1 < *(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2)) {
    iVar1 = *(int *)(*(int *)(iVar5 + 0x40) + iVar1 * 4);
    if (iVar1 != 0) {
      iVar5 = FUN_0043a940(*(undefined4 *)(iVar1 + 0x28));
      if (0 < *(int *)(*(int *)(iVar5 + 0x204) + 0x48)) {
        iVar5 = *(int *)(unaff_EDI + 0x50);
        uVar6 = 0;
        if (*(int *)(unaff_EDI + 0x54) - iVar5 >> 2 != 0) {
          do {
            iVar5 = *(int *)(iVar5 + uVar6 * 4);
            if (iVar5 != 0) {
              iVar2 = *(int *)(iVar5 + 4);
              iVar3 = *(int *)(unaff_EDI + 0x14);
              if ((((-1 < iVar2) && (iVar2 < *(int *)(iVar3 + 0x44) - *(int *)(iVar3 + 0x40) >> 2))
                  && (iVar2 = *(int *)(*(int *)(iVar3 + 0x40) + iVar2 * 4), iVar2 != 0)) &&
                 (*(int *)(iVar2 + 0x24) != *(int *)(iVar1 + 0x24))) {
                cVar4 = FUN_0044e610(*(undefined4 *)(iVar5 + 0x10));
                if (cVar4 == '\0') {
                  return 1;
                }
              }
            }
            iVar5 = *(int *)(unaff_EDI + 0x50);
            uVar6 = uVar6 + 1;
          } while (uVar6 < (uint)(*(int *)(unaff_EDI + 0x54) - iVar5 >> 2));
        }
        return 0;
      }
    }
  }
  return 0;
}



// ==== 00435f70  FUN_00435f70  size=178 ====

uint FUN_00435f70(void)

{
  float fVar1;
  int iVar2;
  int iVar3;
  int in_EAX;
  int iVar4;
  int *piVar5;
  uint uVar6;
  uint uVar7;
  
  uVar6 = *(uint *)(in_EAX + 0x1c);
  iVar2 = *(int *)(in_EAX + 0x14);
  if ((-1 < (int)uVar6) && ((int)uVar6 < *(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2)) {
    iVar4 = *(int *)(*(int *)(iVar2 + 0x40) + uVar6 * 4);
    uVar6 = 0;
    if (iVar4 != 0) {
      iVar4 = FUN_0043a940(*(undefined4 *)(iVar4 + 0x28));
      fVar1 = *(float *)(*(int *)(iVar4 + 0x204) + 0x5c);
      uVar6 = CONCAT22((short)((uint)iVar4 >> 0x10),
                       (ushort)(0.0 < fVar1) << 8 | (ushort)NAN(fVar1) << 10 |
                       (ushort)(fVar1 == 0.0) << 0xe);
      if (fVar1 != 0.0) {
        piVar5 = *(int **)(in_EAX + 0x50);
        uVar6 = *(int *)(in_EAX + 0x54) - (int)piVar5 >> 2;
        uVar7 = 0;
        if (uVar6 != 0) {
          do {
            iVar4 = *piVar5;
            if ((((iVar4 != 0) && (iVar3 = *(int *)(iVar4 + 4), -1 < iVar3)) &&
                (iVar3 < *(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2)) &&
               (((*(int *)(*(int *)(iVar2 + 0x40) + iVar3 * 4) != 0 && (*(int *)(iVar4 + 8) == 9))
                && (*(int *)(iVar4 + 0xc) == 10)))) {
              return CONCAT31((int3)((uint)iVar3 >> 8),1);
            }
            uVar7 = uVar7 + 1;
            piVar5 = piVar5 + 1;
          } while (uVar7 < uVar6);
        }
        return (uint)piVar5 & 0xffffff00;
      }
    }
  }
  return uVar6 & 0xffffff00;
}



// ==== 0043f210  FUN_0043f210  size=504 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0043f210(char param_1)

{
  CCSprite *this;
  code *pcVar1;
  CCScaleTo *pCVar2;
  CCScaleBy *pCVar3;
  CCFiniteTimeAction *pCVar4;
  CCRepeat *pCVar5;
  CCEaseOut *pCVar6;
  CCFadeIn *pCVar7;
  CCFadeTo *pCVar8;
  CCSpawn *pCVar9;
  CCSpriteFrame *pCVar10;
  int unaff_EBX;
  int unaff_ESI;
  float fVar11;
  undefined4 uVar12;
  
  this = *(CCSprite **)(unaff_ESI + 0x30);
  if (this == (CCSprite *)0x0) {
    return;
  }
  if (param_1 == '\0') {
    cocos2d::CCNode::stopAllActions((CCNode *)this);
    pCVar8 = cocos2d::CCFadeTo::actionWithDuration(_DAT_00519ebc,'\0');
    fVar11 = _DAT_0052c12c;
    pCVar2 = cocos2d::CCScaleTo::actionWithDuration(_DAT_00519ebc,_DAT_00519edc);
    pCVar6 = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar2,fVar11);
    pCVar9 = cocos2d::CCSpawn::actionOneTwo
                       ((CCFiniteTimeAction *)pCVar6,(CCFiniteTimeAction *)pCVar8);
    cocos2d::CCNode::runAction(*(CCNode **)(unaff_ESI + 0x30),(CCAction *)pCVar9);
    return;
  }
  switch(unaff_EBX) {
  case 0:
    pCVar10 = *(CCSpriteFrame **)(DAT_0059edbc + 0x200);
    break;
  case 1:
    pCVar10 = *(CCSpriteFrame **)(DAT_0059edbc + 0x204);
    break;
  case 2:
    pCVar10 = *(CCSpriteFrame **)(DAT_0059edbc + 0x208);
    break;
  case 3:
    pCVar10 = *(CCSpriteFrame **)(DAT_0059edbc + 0x20c);
    break;
  case 4:
    pCVar10 = *(CCSpriteFrame **)(DAT_0059edbc + 0x210);
    break;
  default:
    goto switchD_0043f22d_default;
  }
  cocos2d::CCSprite::setDisplayFrame(this,pCVar10);
switchD_0043f22d_default:
  cocos2d::CCNode::stopAllActions(*(CCNode **)(unaff_ESI + 0x30));
  (**(code **)(**(int **)(unaff_ESI + 0x30) + 0x78))(1);
  pcVar1 = *(code **)(**(int **)(unaff_ESI + 0x30) + 0x118);
  if (unaff_EBX == 2) {
    (*pcVar1)(0x3f800000);
    (**(code **)(**(int **)(unaff_ESI + 0x30) + 0x20))(0);
    pCVar2 = cocos2d::CCScaleTo::actionWithDuration(_DAT_0051f190,1.0);
    pCVar3 = cocos2d::CCScaleBy::actionWithDuration(_DAT_0051f190,_DAT_0052c228);
    pCVar4 = (CCFiniteTimeAction *)
             cocos2d::CCSequence::actionOneTwo
                       ((CCFiniteTimeAction *)pCVar3,(CCFiniteTimeAction *)pCVar2);
  }
  else {
    (*pcVar1)(_DAT_0052c218);
    fVar11 = _DAT_0052c218;
    if (unaff_EBX != 3) {
      fVar11 = 1.0;
    }
    pCVar4 = (CCFiniteTimeAction *)cocos2d::CCRotateBy::actionWithDuration(fVar11,_DAT_0052c224);
  }
  uVar12 = 0;
  pCVar5 = cocos2d::CCRepeat::actionWithAction(pCVar4,1000);
  fVar11 = _DAT_0052c12c;
  pCVar2 = cocos2d::CCScaleTo::actionWithDuration(_DAT_00519ebc,1.0);
  pCVar6 = cocos2d::CCEaseOut::actionWithAction((CCActionInterval *)pCVar2,fVar11);
  pCVar7 = cocos2d::CCFadeIn::actionWithDuration(_DAT_00519ebc);
  pCVar4 = cocos2d::CCSpawn::actions((CCFiniteTimeAction *)pCVar7,pCVar6,pCVar5,uVar12);
  cocos2d::CCNode::runAction(*(CCNode **)(unaff_ESI + 0x30),(CCAction *)pCVar4);
  return;
}



// ==== 00444aa0  FUN_00444aa0  size=1572 ====

void __fastcall FUN_00444aa0(int param_1,int param_2,undefined1 *param_3)

{
  int *piVar1;
  char cVar2;
  byte bVar3;
  uint uVar4;
  int iVar5;
  int iVar6;
  undefined4 uVar7;
  int iVar8;
  uint uVar9;
  uint uVar10;
  uint uVar11;
  int iVar12;
  int *unaff_FS_OFFSET;
  undefined4 local_68;
  int local_64;
  undefined1 *local_60;
  int local_5c;
  int local_58;
  int local_54;
  int local_50;
  char local_4a;
  char local_49;
  int local_48;
  int local_44;
  int local_40;
  uint local_3c;
  char local_36;
  char local_35;
  undefined1 local_34 [28];
  uint local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fb869;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_3c = 0;
  uVar7 = *(undefined4 *)(param_1 + 0x28);
  local_60 = param_3;
  local_58 = param_2;
  local_18 = uVar4;
  iVar5 = FUN_0043a940(uVar7);
  local_5c = *(int *)(iVar5 + 0x204);
  if (((((*(int *)(param_1 + 0x54) < *(int *)(local_5c + 0xa0)) ||
        (iVar5 = *(int *)(param_1 + 0x20), param_2 < 0)) ||
       (*(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2 <= param_2)) ||
      (iVar5 = *(int *)(*(int *)(iVar5 + 0x40) + param_2 * 4), local_48 = iVar5, iVar5 == 0)) ||
     (((*(int *)(iVar5 + 0x30) == 10 || (*(int *)(iVar5 + 0x30) == 9)) &&
      (cVar2 = FUN_00445a30(uVar4), cVar2 == '\0')))) goto LAB_004450a6;
  local_35 = FUN_0044e840();
  iVar6 = FUN_0043a940(uVar7);
  local_40 = *(int *)(iVar6 + 0x16c);
  if (local_40 < 0) {
    iVar6 = FUN_0043a940(uVar7);
    if ((*(byte *)(iVar6 + 0x19e) & 1) != 0) {
      local_40 = *(int *)(iVar5 + 0x28);
    }
    if (((-1 < local_40) || (iVar6 = FUN_0043a940(uVar7), (*(byte *)(iVar6 + 0x199) & 8) != 0)) ||
       (0.0 < *(float *)(local_5c + 0x5c))) goto LAB_00444c12;
    if (local_35 == '\0') goto LAB_004450a6;
    cVar2 = FUN_0044e5f0();
    if (cVar2 == '\0') {
      piVar1 = *(int **)(param_1 + 0x44);
      if ((*(int *)(iVar5 + 0x30) != 9) || (iVar6 = FUN_0044e6e0(1), 1 < iVar6)) goto LAB_004450a6;
      local_50 = *(int *)(iVar5 + 0x4c);
      local_54 = *(int *)(iVar5 + 0x48);
      bVar3 = (**(code **)(*piVar1 + 0xd8))(1 - *(int *)(param_1 + 0x2c),&local_54);
joined_r0x00444c9d:
      if (bVar3 == 0) goto LAB_004450a6;
    }
  }
  else {
LAB_00444c12:
    if ((((local_35 == '\0') && (*(int *)(iVar5 + 0x30) != 10)) && (*(int *)(iVar5 + 0x30) != 9)) ||
       ((iVar6 = FUN_0043a940(*(undefined4 *)(iVar5 + 0x28)), (*(byte *)(iVar6 + 0x199) & 4) != 0 &&
        ((*(int *)(iVar5 + 0x30) == 10 || (*(int *)(iVar5 + 0x30) == 9)))))) goto LAB_004450a6;
    iVar6 = FUN_0043a940(local_40);
    if (iVar6 != 0) {
      if ((*(int *)(iVar5 + 0x30) == 10) || (*(int *)(iVar5 + 0x30) == 9)) {
        local_68 = *(undefined4 *)(iVar5 + 0x48);
        local_64 = *(int *)(iVar5 + 0x4c);
        local_50 = *(int *)(param_1 + 0x2c);
        cVar2 = (**(code **)(**(int **)(*(int *)(param_1 + 0x20) + 0x9c) + 0xd8))
                          (1 - local_50,&local_68);
        if (cVar2 != '\0') {
          bVar3 = *(byte *)(iVar6 + 0x199) & 0x40;
          goto joined_r0x00444c9d;
        }
      }
    }
  }
  iVar6 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  if ((*(byte *)(iVar6 + 0x19d) & 4) == 0) {
    iVar12 = 0;
    local_50 = 0;
    iVar6 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x48))();
    if (0 < iVar6) {
      do {
        iVar6 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x4c))(iVar12);
        if (((((iVar6 != 0) && (iVar6 = FUN_0043a940(*(undefined4 *)(iVar6 + 0x28)), iVar6 != 0)) &&
             (*(int *)(iVar6 + 8) == 2)) && (local_40 = *(int *)(iVar6 + 0x1fc), local_40 != 0)) &&
           ((cVar2 = FUN_0048d030(), cVar2 != '\0' ||
            (((cVar2 = FUN_0048d030(), cVar2 != '\0' && (iVar6 = FUN_0044e6e0(1), 1 < iVar6)) &&
             (cVar2 = FUN_0044e5f0(), cVar2 != '\0')))))) goto LAB_004450a6;
        iVar12 = local_50 + 1;
        local_50 = iVar12;
        iVar6 = (**(code **)(**(int **)(iVar5 + 0x50) + 0x48))();
      } while (iVar12 < iVar6);
    }
    uVar7 = *(undefined4 *)(iVar5 + 0x28);
    iVar5 = FUN_0043a940(uVar7);
    if (*(int *)(iVar5 + 0x1fc) != 0) {
      iVar5 = FUN_0043a940(uVar7);
      local_50 = *(int *)(iVar5 + 0x1fc);
      cVar2 = FUN_0048d030();
      if ((cVar2 != '\0') ||
         (((cVar2 = FUN_0048d030(), cVar2 != '\0' && (iVar5 = FUN_0044e6e0(1), 1 < iVar5)) &&
          (cVar2 = FUN_0044e5f0(), cVar2 != '\0')))) goto LAB_004450a6;
    }
  }
  iVar5 = *(int *)(param_1 + 0x20);
  if ((local_58 < *(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2) &&
     (iVar5 = *(int *)(*(int *)(iVar5 + 0x40) + local_58 * 4), iVar5 != 0)) {
    if (*(int *)(iVar5 + 0x44) == *(int *)(param_1 + 0x44)) {
      local_68 = *(undefined4 *)(iVar5 + 0x48);
      uVar11 = *(int *)(iVar5 + 0x48) - *(int *)(param_1 + 0x48);
      local_64 = *(int *)(iVar5 + 0x4c);
      uVar4 = local_64 - *(int *)(param_1 + 0x4c);
      uVar9 = (int)uVar4 >> 0x1f;
      uVar10 = (int)uVar11 >> 0x1f;
      iVar5 = ((uVar4 ^ uVar9) - uVar9) + ((uVar11 ^ uVar10) - uVar10);
    }
    else {
      iVar5 = 10000000;
    }
  }
  else {
    iVar5 = 10000000;
  }
  local_40 = FUN_0044dff0(param_1);
  if (local_40 < iVar5) {
    if (*(char *)(local_5c + 0x26) == '\0') {
LAB_00444e6f:
      local_36 = '\0';
    }
    else {
      FUN_00402aa0("spottingBuff");
      local_8 = 0;
      local_3c = 1;
      uVar7 = FUN_0043a9b0(local_34);
      cVar2 = FUN_0044bb10(uVar7);
      local_36 = '\x01';
      if (cVar2 == '\0') goto LAB_00444e6f;
    }
    local_8 = 0xffffffff;
    if ((local_3c & 1) != 0) {
      FUN_00402850();
    }
    local_3c = 0;
    local_49 = FUN_00445a70(&local_3c);
    if (((local_49 == '\0') && (local_3c != 0)) && (local_60 != (undefined1 *)0x0)) {
      *local_60 = 1;
    }
    local_4a = FUN_00445ba0();
    uVar4 = *(int *)(param_1 + 0x48) - *(int *)(local_48 + 0x48);
    uVar11 = (int)uVar4 >> 0x1f;
    iVar6 = (uVar4 ^ uVar11) - uVar11;
    uVar4 = *(int *)(param_1 + 0x4c) - *(int *)(local_48 + 0x4c);
    uVar11 = (int)uVar4 >> 0x1f;
    iVar5 = (uVar4 ^ uVar11) - uVar11;
    local_35 = '\0';
    if ((*(int *)(local_48 + 0x4c) == *(int *)(param_1 + 0x4c)) &&
       (((*(int *)(param_1 + 0x48) < *(int *)(local_48 + 0x48) &&
         (iVar12 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)),
         iVar6 <= *(int *)(iVar12 + 0x188) + local_40)) ||
        ((*(int *)(local_48 + 0x48) < *(int *)(param_1 + 0x48) &&
         (iVar12 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)),
         iVar6 <= local_40 - *(int *)(iVar12 + 0x184))))))) {
      local_35 = '\x01';
    }
    if ((*(int *)(local_48 + 0x48) == *(int *)(param_1 + 0x48)) &&
       (((*(int *)(param_1 + 0x4c) < *(int *)(local_48 + 0x4c) &&
         (iVar6 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)),
         iVar5 <= *(int *)(iVar6 + 400) + local_40)) ||
        ((*(int *)(local_48 + 0x4c) < *(int *)(param_1 + 0x4c) &&
         (iVar6 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)),
         iVar5 <= local_40 - *(int *)(iVar6 + 0x18c))))))) {
      local_35 = '\x01';
    }
    if ((((local_36 == '\0') && (local_49 == '\0')) && (local_35 == '\0')) && (local_4a == '\0'))
    goto LAB_004450a6;
  }
  if (DAT_005a09e4 != '\0') {
    local_54 = *(int *)(local_48 + 0x48);
    iVar5 = *(int *)(param_1 + 0x48);
    local_50 = *(int *)(local_48 + 0x4c);
    if ((local_54 != iVar5) && (local_50 != *(int *)(param_1 + 0x4c))) goto LAB_004450a6;
    if (DAT_005a09e5 != '\0') {
      uVar4 = local_50 - *(int *)(param_1 + 0x4c);
      uVar11 = local_54 - iVar5;
      iVar6 = 0;
      if (uVar11 != 0) {
        local_3c = (uVar11 ^ (int)uVar11 >> 0x1f) - ((int)uVar11 >> 0x1f);
        iVar6 = (int)uVar11 / (int)local_3c;
      }
      iVar12 = 0;
      if (uVar4 != 0) {
        local_3c = (uVar4 ^ (int)uVar4 >> 0x1f) - ((int)uVar4 >> 0x1f);
        iVar12 = (int)uVar4 / (int)local_3c;
      }
      local_40 = *(int *)(param_1 + 0x4c);
      local_44 = iVar5;
      do {
        local_44 = local_44 + iVar6;
        local_40 = local_40 + iVar12;
        if ((local_44 == local_54) && (local_40 == local_50)) goto LAB_0044505e;
        iVar8 = (**(code **)(**(int **)(param_1 + 0x44) + 0x54))(&local_44);
        iVar5 = *(int *)(param_1 + 0x20);
      } while (((iVar8 < 0) ||
               (((*(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2 <= iVar8 ||
                 (iVar5 = *(int *)(*(int *)(iVar5 + 0x40) + iVar8 * 4), iVar5 == 0)) ||
                (iVar5 = *(int *)(iVar5 + 0x30), iVar5 == 10)))) || (iVar5 == 9));
      goto LAB_004450a6;
    }
  }
LAB_0044505e:
  if (((DAT_005a09e6 != '\0') && (*(float *)(local_5c + 0x20) <= 0.0)) &&
     ((*(char *)(local_5c + 0x24) == '\0' &&
      ((cVar2 = FUN_0044f440(0), cVar2 != '\0' && (local_60 != (undefined1 *)0x0)))))) {
    *local_60 = 1;
  }
LAB_004450a6:
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_18 ^ (uint)&stack0xfffffffc);
  return;
}



// ==== 004450d0  FUN_004450d0  size=858 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 __thiscall FUN_004450d0(int param_1,int param_2,char param_3,char param_4)

{
  undefined4 uVar1;
  bool bVar2;
  char cVar3;
  char cVar4;
  bool bVar5;
  int iVar6;
  int iVar7;
  int iVar8;
  float10 fVar9;
  
  iVar6 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  if ((*(byte *)(iVar6 + 0x198) & 2) == 0) {
    return 0;
  }
  iVar6 = *(int *)(param_1 + 0x20);
  if (param_2 < 0) {
    return 0;
  }
  if (*(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2 <= param_2) {
    return 0;
  }
  iVar6 = *(int *)(*(int *)(iVar6 + 0x40) + param_2 * 4);
  if (iVar6 == 0) {
    return 0;
  }
  if (param_2 == *(int *)(param_1 + 0x24)) {
    return 0;
  }
  if (*(int *)(iVar6 + 0x2c) != *(int *)(param_1 + 0x2c)) {
    return 0;
  }
  iVar7 = FUN_0043a940(*(undefined4 *)(iVar6 + 0x28));
  cVar3 = FUN_004019f0(iVar7 + 0x28,"Structure");
  uVar1 = *(undefined4 *)(param_1 + 0x28);
  iVar7 = FUN_0043a940(uVar1);
  if (((*(byte *)(iVar7 + 0x19d) & 0x20) != 0) && (cVar3 == '\0')) {
    return 0;
  }
  iVar7 = FUN_0043a940(*(undefined4 *)(iVar6 + 0x28));
  if ((*(byte *)(iVar7 + 0x198) & 0x40) == 0) {
    cVar4 = FUN_0044eae0();
    if (cVar4 == '\0') {
LAB_00445191:
      bVar2 = false;
    }
    else {
      iVar7 = FUN_0043a940(uVar1);
      bVar2 = true;
      if ((*(byte *)(iVar7 + 0x19a) & 2) == 0) goto LAB_00445191;
    }
    iVar7 = FUN_0043a940(uVar1);
    if (((*(byte *)(iVar7 + 0x19d) & 0x20) == 0) || (cVar3 == '\0')) {
      bVar5 = false;
    }
    else {
      bVar5 = true;
    }
    if ((!bVar2) && (!bVar5)) {
      return 0;
    }
  }
  if (((*(int *)(iVar6 + 0x30) == 10) || (*(int *)(iVar6 + 0x30) == 9)) &&
     (iVar7 = FUN_0043a940(uVar1), (*(byte *)(iVar7 + 0x198) & 4) == 0)) {
    return 0;
  }
  if ((_DAT_005a192c & 1) == 0) {
    _DAT_005a192c = _DAT_005a192c | 1;
    DAT_005a191c = 0;
    _DAT_005a1920 = 0;
    _DAT_005a1924 = 0;
    _atexit((_func_4879 *)&LAB_0050b1c0);
  }
  iVar7 = FUN_0044ca20(iVar6,1 - *(int *)(param_1 + 0x2c),&DAT_005a191c);
  if (iVar7 < 1) {
LAB_0044523e:
    bVar2 = false;
  }
  else {
    iVar7 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    bVar2 = true;
    if ((*(byte *)(iVar7 + 0x198) & 8) == 0) goto LAB_0044523e;
  }
  uVar1 = *(undefined4 *)(param_1 + 0x28);
  iVar7 = FUN_0043a940(uVar1);
  if (*(int *)(iVar7 + 300) < 0) {
LAB_00445272:
    bVar5 = false;
  }
  else {
    iVar7 = FUN_0043a940(uVar1);
    cVar3 = FUN_0044bb10(*(undefined4 *)(iVar7 + 300));
    if (cVar3 != '\0') goto LAB_00445272;
    bVar5 = true;
  }
  iVar7 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  if ((((*(byte *)(iVar7 + 0x19a) & 4) != 0) || (bVar5)) || (bVar5 = false, bVar2)) {
    bVar5 = true;
  }
  iVar7 = *(int *)(iVar6 + 0x38);
  iVar8 = FUN_0044dbf0(iVar6,0);
  if (iVar7 < iVar8) {
    fVar9 = (float10)FUN_0044e160(param_1);
    bVar2 = true;
    if ((float10)_DAT_0051f764 < fVar9) goto LAB_004452c5;
  }
  bVar2 = false;
LAB_004452c5:
  if ((bVar5) || (bVar2)) {
    uVar1 = *(undefined4 *)(param_1 + 0x28);
    iVar7 = FUN_0043a940(uVar1);
    if ((*(char *)(iVar7 + 0x19b) != '\0') || ((*(int *)(param_1 + 0x6c) != param_2 || (bVar2)))) {
      if ((param_4 != '\0') &&
         ((iVar7 = FUN_0043a940(uVar1), *(char *)(*(int *)(iVar7 + 0x204) + 0x38) != '\0' &&
          (iVar7 = FUN_0043a940(uVar1), *(int *)(iVar7 + 300) < 0)))) {
        if ((_DAT_005a192c & 2) == 0) {
          _DAT_005a192c = _DAT_005a192c | 2;
          DAT_005a13ac = 0;
          DAT_005a13b0 = 0;
          _DAT_005a13b4 = 0;
          _atexit((_func_4879 *)&LAB_0050b180);
        }
        FUN_00451090(DAT_005a13ac,DAT_005a13b0);
        iVar7 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        iVar6 = FUN_0044eb30(&DAT_005a13ac,iVar6,*(undefined4 *)(param_1 + 0x24),
                             *(undefined4 *)(*(int *)(iVar7 + 0x204) + 0x30));
        if (iVar6 < 1) {
          return 0;
        }
      }
      if (param_3 != '\0') {
        FUN_0044dff0(param_1);
        FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        iVar6 = FUN_004f30a0();
        iVar7 = FUN_0044e6e0(1);
        if (iVar6 < iVar7) {
          return 0;
        }
      }
      uVar1 = *(undefined4 *)(param_1 + 0x28);
      iVar6 = FUN_0043a940(uVar1);
      if (0.0 < *(float *)(iVar6 + 0x164)) {
        FUN_0043a940(uVar1);
        iVar6 = FUN_004f30a0();
        if (iVar6 < 1) {
          return 0;
        }
      }
      return 1;
    }
  }
  return 0;
}



// ==== 00445a70  FUN_00445a70  size=298 ====

undefined4 FUN_00445a70(undefined4 *param_1)

{
  int iVar1;
  char cVar2;
  int in_EAX;
  int iVar3;
  uint uVar4;
  undefined4 extraout_ECX;
  uint uVar5;
  uint uVar6;
  uint uVar7;
  int iVar8;
  int unaff_EDI;
  int local_10;
  int local_c;
  
  iVar8 = *(int *)(unaff_EDI + 0x20);
  if (((-1 < in_EAX) && (in_EAX < *(int *)(iVar8 + 0x44) - *(int *)(iVar8 + 0x40) >> 2)) &&
     (iVar1 = *(int *)(*(int *)(iVar8 + 0x40) + in_EAX * 4), iVar1 != 0)) {
    iVar3 = FUN_0043a940(*(undefined4 *)(unaff_EDI + 0x28));
    local_c = *(int *)(iVar3 + 0x204);
    if (local_c != 0) {
      if ((in_EAX < *(int *)(iVar8 + 0x44) - *(int *)(iVar8 + 0x40) >> 2) &&
         (iVar8 = *(int *)(*(int *)(iVar8 + 0x40) + in_EAX * 4), iVar8 != 0)) {
        if (*(int *)(iVar8 + 0x44) == *(int *)(unaff_EDI + 0x44)) {
          uVar7 = *(int *)(iVar8 + 0x48) - *(int *)(unaff_EDI + 0x48);
          uVar4 = *(int *)(iVar8 + 0x4c) - *(int *)(unaff_EDI + 0x4c);
          uVar5 = (int)uVar4 >> 0x1f;
          uVar6 = (int)uVar7 >> 0x1f;
          iVar8 = ((uVar4 ^ uVar5) - uVar5) + ((uVar7 ^ uVar6) - uVar6);
        }
        else {
          iVar8 = 10000000;
        }
      }
      else {
        iVar8 = 10000000;
      }
      if (((iVar8 <= *(int *)(local_c + 0x1c)) && (iVar3 = FUN_0044dff0(unaff_EDI), iVar3 < iVar8))
         && (*(int *)(iVar1 + 0x4c) == *(int *)(unaff_EDI + 0x4c))) {
        local_10 = *(int *)(iVar1 + 0x48);
        local_c = *(undefined4 *)(iVar1 + 0x4c);
        if (*(int *)(unaff_EDI + 0x48) < local_10) {
          local_10 = local_10 + -1;
        }
        else {
          local_10 = local_10 + 1;
        }
        (**(code **)(**(int **)(*(int *)(unaff_EDI + 0x20) + 0x9c) + 0x54))(&local_10);
        iVar8 = FUN_00456c30();
        if ((iVar8 != 0) && (cVar2 = FUN_0044e5f0(), cVar2 != '\0')) {
          if (param_1 == (undefined4 *)0x0) {
            return 0;
          }
          *param_1 = extraout_ECX;
          return 0;
        }
        return 1;
      }
    }
  }
  return 0;
}



// ==== 00445ba0  FUN_00445ba0  size=300 ====

void __fastcall FUN_00445ba0(int param_1,int param_2)

{
  int iVar1;
  undefined4 uVar2;
  uint uVar3;
  uint uVar4;
  uint uVar5;
  int iVar6;
  uint uVar7;
  int *unaff_FS_OFFSET;
  undefined1 local_30 [28];
  uint local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fb7e8;
  local_10 = *unaff_FS_OFFSET;
  local_14 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  iVar6 = *(int *)(param_1 + 0x20);
  if (((-1 < param_2) && (param_2 < *(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2)) &&
     (*(int *)(*(int *)(iVar6 + 0x40) + param_2 * 4) != 0)) {
    iVar1 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    if (*(int *)(iVar1 + 0x204) != 0) {
      if ((param_2 < *(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2) &&
         (iVar6 = *(int *)(*(int *)(iVar6 + 0x40) + param_2 * 4), iVar6 != 0)) {
        if (*(int *)(iVar6 + 0x44) == *(int *)(param_1 + 0x44)) {
          uVar3 = *(int *)(iVar6 + 0x4c) - *(int *)(param_1 + 0x4c);
          uVar7 = *(int *)(iVar6 + 0x48) - *(int *)(param_1 + 0x48);
          uVar4 = (int)uVar3 >> 0x1f;
          uVar5 = (int)uVar7 >> 0x1f;
          iVar6 = ((uVar3 ^ uVar4) - uVar4) + ((uVar7 ^ uVar5) - uVar5);
        }
        else {
          iVar6 = 10000000;
        }
      }
      else {
        iVar6 = 10000000;
      }
      if ((iVar6 <= *(int *)(*(int *)(iVar1 + 0x204) + 0x28)) &&
         (iVar1 = FUN_0044dff0(param_1), iVar1 < iVar6)) {
        FUN_00402aa0("spottingBuff");
        local_8 = 0;
        uVar2 = FUN_0043a9b0(local_30);
        FUN_0044bb10(uVar2);
        FUN_00402850();
      }
    }
  }
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_14 ^ (uint)&stack0xfffffffc);
  return;
}



// ==== 00445cd0  FUN_00445cd0  size=1012 ====

int FUN_00445cd0(int param_1,int param_2,uint param_3)

{
  void *_Dst;
  undefined4 *puVar1;
  undefined4 uVar2;
  char cVar3;
  int *in_EAX;
  int iVar4;
  int iVar5;
  int *piVar6;
  int iVar7;
  uint uVar8;
  uint uVar9;
  uint uVar10;
  uint uVar11;
  int local_1c;
  int local_18;
  undefined4 local_14;
  int local_10;
  char local_9;
  
  iVar4 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_18 = *(int *)(iVar4 + 0x204);
  if (local_18 == 0) {
    return 0;
  }
  iVar4 = *(int *)(param_1 + 0x20);
  if ((param_2 < 0) || (*(int *)(iVar4 + 0x44) - *(int *)(iVar4 + 0x40) >> 2 <= param_2)) {
    local_1c = 0;
  }
  else {
    local_1c = *(int *)(*(int *)(iVar4 + 0x40) + param_2 * 4);
  }
  iVar5 = local_1c;
  if ((*(char *)(local_18 + 0x75) == '\0') && (local_1c == 0)) {
    return 0;
  }
  local_9 = '\0';
  if ((((param_2 < 0) || (*(int *)(iVar4 + 0x44) - *(int *)(iVar4 + 0x40) >> 2 <= param_2)) ||
      (iVar4 = *(int *)(*(int *)(iVar4 + 0x40) + param_2 * 4), iVar4 == 0)) ||
     (*(int *)(iVar4 + 0x44) != *(int *)(param_1 + 0x44))) {
LAB_00445da1:
    local_9 = '\x01';
  }
  else {
    local_14 = *(undefined4 *)(iVar4 + 0x48);
    uVar11 = *(int *)(iVar4 + 0x48) - *(int *)(param_1 + 0x48);
    local_10 = *(int *)(iVar4 + 0x4c);
    uVar8 = local_10 - *(int *)(param_1 + 0x4c);
    uVar9 = (int)uVar8 >> 0x1f;
    uVar10 = (int)uVar11 >> 0x1f;
    if (1 < (int)(((uVar8 ^ uVar9) - uVar9) + ((uVar11 ^ uVar10) - uVar10))) goto LAB_00445da1;
  }
  iVar4 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_10 = *(int *)(iVar4 + 0x150);
  if ((0 < *(int *)(local_18 + 0xa8)) && (param_3 != 0)) {
    iVar4 = FUN_00450f60();
    local_10 = local_10 + iVar4;
  }
  if ((local_9 == '\0') && (*(char *)(local_18 + 0x50) != '\0')) {
    local_10 = 0;
  }
  if (0.0 < *(float *)(local_18 + 0x5c)) {
    if (iVar5 == 0) goto LAB_00445e42;
    if ((*(int *)(iVar5 + 0x30) != 10) && (*(int *)(iVar5 + 0x30) != 9)) {
      local_10 = 0;
    }
  }
  if (iVar5 != 0) {
    if (((*(int *)(iVar5 + 0x30) == 10) || (*(int *)(iVar5 + 0x30) == 9)) &&
       (*(float *)(local_18 + 0x5c) == 0.0)) {
      local_10 = 0;
    }
    cVar3 = FUN_0044bb70(iVar5,7);
    if (cVar3 != '\0') {
      local_10 = 0;
    }
  }
LAB_00445e42:
  _Dst = (void *)*in_EAX;
  if (_Dst != (void *)in_EAX[1]) {
    memmove(_Dst,(void *)in_EAX[1],0);
    in_EAX[1] = (int)_Dst;
  }
  if (local_10 < 1) {
    iVar4 = local_1c;
    if ((0.0 < *(float *)(local_18 + 0x20)) && (local_1c != 0)) {
      iVar5 = *(int *)(param_1 + 0x4c);
      if ((iVar5 == *(int *)(local_1c + 0x4c)) ||
         (iVar4 = *(int *)(local_1c + 0x4c), *(int *)(param_1 + 0x48) == *(int *)(local_1c + 0x48)))
      {
        local_1c = *(int *)(local_1c + 0x4c);
        if (*(char *)(local_18 + 0x25) != '\0') {
          uVar2 = *(undefined4 *)(param_1 + 0x28);
          FUN_0043a940(uVar2);
          FUN_0043a940(uVar2);
          iVar4 = FUN_0043a940(uVar2);
          iVar7 = FUN_0043a940(uVar2);
          iVar7 = *(int *)(iVar4 + 400) + *(int *)(iVar7 + 0x14c);
          iVar4 = local_1c - iVar5;
          if (iVar5 < local_1c) {
            local_1c = iVar5 + iVar7;
            iVar4 = local_1c - iVar5;
          }
          if (SBORROW4(local_1c,iVar5) != iVar4 < 0) {
            local_1c = iVar5 - iVar7;
          }
        }
        (**(code **)(**(int **)(param_1 + 0x44) + 0x6c))();
        return in_EAX[1] - *in_EAX >> 2;
      }
    }
    local_1c = iVar4;
    FUN_004363f0();
  }
  else {
    local_1c = 0;
    local_14 = 0;
    local_10 = 0;
    (**(code **)(**(int **)(param_1 + 0x44) + 0x68))();
    uVar8 = 1;
    if (1 < (uint)(in_EAX[1] - *in_EAX >> 2)) {
      do {
        puVar1 = (undefined4 *)*in_EAX;
        if (puVar1[uVar8] == param_2) {
          uVar2 = puVar1[uVar8];
          puVar1[uVar8] = *puVar1;
          *puVar1 = uVar2;
        }
        uVar8 = uVar8 + 1;
      } while (uVar8 < (uint)(in_EAX[1] - *in_EAX >> 2));
    }
    if ((*(char *)(local_18 + 0x51) != '\0') && (param_3 = 0, in_EAX[1] - *in_EAX >> 2 != 0)) {
      do {
        iVar4 = *(int *)(*in_EAX + param_3 * 4);
        iVar5 = *(int *)(param_1 + 0x20);
        if (((-1 < iVar4) &&
            ((iVar4 < *(int *)(iVar5 + 0x44) - *(int *)(iVar5 + 0x40) >> 2 &&
             (iVar4 = *(int *)(*(int *)(iVar5 + 0x40) + iVar4 * 4), iVar4 != 0)))) &&
           (*(int *)(iVar4 + 0x2c) != *(int *)(param_1 + 0x2c))) {
          local_1c = 0;
          cVar3 = FUN_0044f440(&local_1c);
          iVar4 = local_1c;
          if ((cVar3 != '\0') && (local_1c != 0)) {
            iVar5 = FUN_0044e6e0(0);
            if (iVar5 == 1) {
              iVar5 = in_EAX[1];
              local_1c = *(int *)(iVar4 + 0x24);
              piVar6 = (int *)FUN_004512c0(*in_EAX,iVar5,&local_1c);
              if (*piVar6 == iVar5) {
                local_1c = *(int *)(iVar4 + 0x24);
                FUN_004363f0();
              }
            }
            *(undefined4 *)(*in_EAX + param_3 * 4) = 0xffffffff;
          }
        }
        param_3 = param_3 + 1;
      } while (param_3 < (uint)(in_EAX[1] - *in_EAX >> 2));
      return in_EAX[1] - *in_EAX >> 2;
    }
  }
  return in_EAX[1] - *in_EAX >> 2;
}



// ==== 004460d0  FUN_004460d0  size=6830 ====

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



// ==== 00447cd0  FUN_00447cd0  size=2351 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __fastcall FUN_00447cd0(int param_1,float param_2,int param_3)

{
  float fVar1;
  bool bVar2;
  char cVar3;
  uint uVar4;
  int iVar5;
  int iVar6;
  undefined4 uVar7;
  int iVar8;
  int iVar9;
  int *piVar10;
  void *pvVar11;
  int *unaff_FS_OFFSET;
  float10 fVar12;
  void *local_a4;
  int local_a0;
  undefined4 local_9c;
  void *local_94;
  int local_90;
  undefined4 local_8c;
  int local_84;
  int local_80;
  int local_7c;
  uint local_78;
  int local_74;
  int local_70;
  int local_6c;
  int local_68;
  undefined4 local_64;
  undefined4 local_60;
  int local_5c;
  uint local_58;
  undefined4 local_54;
  float local_50;
  int local_4c;
  int local_48;
  float local_44;
  undefined4 local_40;
  float local_3c;
  char local_35;
  void *local_34 [4];
  undefined4 local_24;
  uint local_20;
  uint local_18;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_00501e5f;
  local_10 = *unaff_FS_OFFSET;
  uVar4 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_58 = 0;
  iVar6 = *(int *)(param_1 + 0x20);
  local_68 = param_3;
  local_7c = param_1;
  local_3c = param_2;
  local_18 = uVar4;
  if ((iVar6 != 0) && (iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28)), iVar5 != 0)) {
    iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
    local_74 = *(int *)(iVar5 + 0x204);
    if (local_74 != 0) {
      if (-1 < *(int *)(param_1 + 0x6c)) {
        iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        local_50 = *(float *)(iVar5 + 0x1e4);
        if ((local_50 == 0.0) && (*(char *)(local_68 + 0xc4) != '\0')) goto LAB_00447f7c;
      }
      if (((int)param_2 < 0) ||
         (*(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2 <= (int)param_2)) {
        local_5c = 0;
      }
      else {
        local_5c = *(int *)(*(int *)(iVar6 + 0x40) + (int)param_2 * 4);
      }
      iVar6 = FUN_004314e0(uVar4);
      fVar12 = (float10)FUN_0044dfb0();
      *(float *)(iVar6 + 0x10) = (float)fVar12;
      uVar7 = FUN_0044d140(param_1);
      *(undefined4 *)(iVar6 + 0x30) = uVar7;
      local_a4 = (void *)0x0;
      local_a0 = 0;
      local_9c = 0;
      local_8 = 0;
      iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
      local_35 = '\0';
      local_94 = (void *)0x0;
      local_90 = 0;
      local_8c = 0;
      local_8 = CONCAT31(local_8._1_3_,1);
      if (*(int *)(iVar5 + 0x150) < 1) {
        if ((*(int *)(local_74 + 0x2c) < 1) || (*(int *)(local_74 + 0x30) < 1)) {
          FUN_004363f0();
          param_1 = local_7c;
        }
        else {
          FUN_004365b0();
          FUN_0044eb30(&local_94,local_5c,*(undefined4 *)(param_1 + 0x24),
                       *(undefined4 *)(local_74 + 0x30));
          iVar5 = local_90 - (int)local_94 >> 0x1f;
          uVar4 = 0;
          if ((local_90 - (int)local_94) / 0x14 + iVar5 != iVar5) {
            local_4c = 0;
            pvVar11 = local_94;
            do {
              if (*(int *)((int)pvVar11 + local_4c) != 0) {
                local_50 = *(float *)(*(int *)((int)pvVar11 + local_4c) + 0x24);
                FUN_004363f0();
                pvVar11 = local_94;
                param_1 = local_7c;
              }
              local_4c = local_4c + 0x14;
              uVar4 = uVar4 + 1;
            } while (uVar4 < (uint)((local_90 - (int)pvVar11) / 0x14));
          }
          local_35 = '\x01';
        }
      }
      else {
        local_40 = *(undefined4 *)(local_5c + 0x48);
        local_3c = *(float *)(local_5c + 0x4c);
        local_64 = 0;
        local_60 = 0;
        local_54 = 0;
        local_50 = 0.0;
        (**(code **)(**(int **)(param_1 + 0x44) + 0x68))
                  (&local_a4,&local_40,*(int *)(iVar5 + 0x150),1,&local_54,&local_64);
      }
      uVar7 = *(undefined4 *)(param_1 + 0x28);
      local_6c = -1;
      iVar5 = FUN_0043a940(uVar7);
      local_50 = *(float *)(iVar5 + 0x164);
      if (0.0 < local_50) {
        iVar5 = FUN_0043a940(uVar7);
        local_3c = *(float *)(iVar5 + 0x164);
        local_50 = (float)(*(int *)(param_1 + 0x38) + -100);
        local_6c = FUN_004f30a0();
        if (local_6c < 1) {
          FUN_004790d0();
          FUN_004790d0();
          goto LAB_00447f7c;
        }
      }
      local_4c = 0;
      local_50 = (float)((uint)local_50 & 0xffffff00);
      local_84 = 0;
      local_78 = 0;
      if (local_a0 - (int)local_a4 >> 2 != 0) {
        local_80 = 0;
        do {
          iVar5 = local_78 * 4;
          cVar3 = FUN_004450d0(*(undefined4 *)(iVar5 + (int)local_a4),0,0);
          if (cVar3 != '\0') {
            iVar5 = *(int *)(iVar5 + (int)local_a4);
            iVar8 = *(int *)(param_1 + 0x20);
            if (((-1 < iVar5) && (iVar5 < *(int *)(iVar8 + 0x44) - *(int *)(iVar8 + 0x40) >> 2)) &&
               (local_48 = *(int *)(*(int *)(iVar8 + 0x40) + iVar5 * 4), local_48 != 0)) {
              local_70 = FUN_004314e0();
              iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
              iVar5 = *(int *)(iVar5 + 300);
              if ((-1 < iVar5) &&
                 (local_44 = (float)FUN_00456b70(iVar5,*(undefined4 *)(param_1 + 0x2c)),
                 -1 < (int)local_44)) {
                iVar8 = FUN_00456c30();
                if (iVar8 != 0) {
                  *(undefined4 *)(iVar8 + 0x58) = *(undefined4 *)(param_1 + 0x24);
                }
                iVar8 = FUN_0043a940(iVar5);
                if (*(char *)(*(int *)(iVar8 + 0x1fc) + 0x20) != '\0') {
                  local_3c = *(float *)(param_1 + 0x24);
                  (**(code **)(**(int **)(*(int *)(param_1 + 0x20) + 0x9c) + 0xdc))
                            (iVar5,local_3c,0xffffffff);
                }
                FUN_0044bef0(local_44,local_68);
                cVar3 = FUN_0044eae0();
                if ((cVar3 != '\0') && (cVar3 = FUN_004019f0(iVar8 + 0xc,"shield"), cVar3 != '\0'))
                {
                  FUN_00402b70(0);
                }
                FUN_00402aa0("tf2-gun");
                local_8._0_1_ = 2;
                iVar5 = *(int *)(iVar8 + 4);
                iVar8 = FUN_0043a9b0(local_34);
                local_8 = CONCAT31(local_8._1_3_,1);
                FUN_00402850();
                if (iVar5 == iVar8) {
                  FUN_00402ea0();
                  iVar5 = FUN_00402e30();
                  if (2 < iVar5) {
                    FUN_00402b70(0);
                  }
                }
              }
              iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
              iVar5 = local_48;
              if (((*(byte *)(iVar8 + 0x198) & 8) != 0) &&
                 (cVar3 = FUN_0044c980(1 - *(int *)(param_1 + 0x2c)), cVar3 != '\0')) {
                if (4 < *(uint *)(local_70 + 0x7c)) {
                  **(uint **)(local_70 + 0x6c) = **(uint **)(local_70 + 0x6c) | 8;
                }
                FUN_00402ea0();
                iVar8 = FUN_00402e50(0x42);
                if (iVar8 != 0) {
                  FUN_00402b70(0);
                }
              }
              local_44 = 1.0;
              if ((local_35 != '\0') && (0.0 < *(float *)(local_74 + 0x34))) {
                fVar1 = *(float *)(local_74 + 0x34);
                uVar4 = 0;
                local_3c = fVar1;
                if (7 < (int)local_78) {
                  iVar8 = (local_78 - 8 >> 3) + 1;
                  uVar4 = iVar8 * 8;
                  do {
                    iVar8 = iVar8 + -1;
                    local_3c = fVar1 * local_44 * fVar1 * fVar1 * fVar1 * fVar1 * fVar1 * fVar1;
                    local_44 = local_3c * fVar1;
                  } while (iVar8 != 0);
                }
                if (uVar4 < local_78) {
                  iVar8 = local_78 - uVar4;
                  do {
                    iVar8 = iVar8 + -1;
                    local_44 = fVar1 * local_44;
                  } while (iVar8 != 0);
                }
              }
              iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
              local_60 = *(undefined4 *)(iVar8 + 0x154);
              local_3c = (float)FUN_0044d140(param_1);
              iVar8 = FUN_004f30a0();
              if ((-1 < local_6c) && (local_6c < iVar8)) {
                iVar8 = local_6c;
              }
              if ((*(int *)(iVar5 + 0x30) == 10) || (*(int *)(iVar5 + 0x30) == 9)) {
                iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
                local_60 = *(undefined4 *)(iVar5 + 0x174);
                local_44 = (float)FUN_00448600(iVar8,local_60);
                local_20 = 0xf;
                local_24 = 0;
                local_34[0] = (void *)((uint)local_34[0] & 0xffffff00);
                FUN_004029a0("cleric",6);
                local_8._0_1_ = 3;
                iVar5 = *(int *)(param_1 + 0x28);
                iVar8 = FUN_0043a9b0(local_34);
                local_8 = CONCAT31(local_8._1_3_,1);
                if (0xf < local_20) {
                  operator_delete(local_34[0]);
                }
                if (iVar5 == iVar8) {
                  FUN_00402ea0();
                }
              }
              else {
                local_44 = (float)FUN_004490e0(iVar8);
                fVar12 = (float10)FUN_0044dfb0();
                if ((float10)1 == fVar12) {
                  FUN_00402aa0("cleric");
                  local_8 = CONCAT31(local_8._1_3_,4);
                  local_58 = local_58 | 1;
                  iVar5 = *(int *)(param_1 + 0x28);
                  iVar8 = FUN_0043a9b0(local_34);
                  if (iVar5 != iVar8) goto LAB_00448355;
                  bVar2 = true;
                }
                else {
LAB_00448355:
                  bVar2 = false;
                }
                local_8 = 1;
                if ((local_58 & 1) != 0) {
                  local_58 = local_58 & 0xfffffffe;
                  FUN_00402850();
                }
                if (bVar2) {
                  iVar5 = DAT_0059ee20 - DAT_0059ee1c >> 0x1f;
                  iVar8 = (DAT_0059ee20 - DAT_0059ee1c) / 0x24 + iVar5;
                  uVar4 = 0;
                  if (iVar8 != iVar5) {
                    piVar10 = (int *)(DAT_0059ee1c + 4);
                    do {
                      if (((*(int *)(local_48 + 0x24) < 0) ||
                          (*(int *)(local_48 + 0x24) == piVar10[1])) && (*piVar10 == 0x14)) {
                        if ((-1 < (int)uVar4) && (*(int *)(DAT_0059ee1c + 0x10 + uVar4 * 0x24) == 1)
                           ) {
                          FUN_00402b70(0);
                        }
                        break;
                      }
                      uVar4 = uVar4 + 1;
                      piVar10 = piVar10 + 9;
                    } while (uVar4 < (uint)(iVar8 - iVar5));
                  }
                }
              }
              local_4c = local_4c + (int)local_44;
              local_6c = local_6c - (int)local_44;
              local_50 = (float)CONCAT31(local_50._1_3_,local_44 != 0.0);
              if (local_6c == 0) break;
              if ((local_35 != '\0') && (0 < (int)local_44)) {
                local_84 = local_84 + 1;
              }
              if (*(int *)(local_48 + 0x30) == 9) {
                local_3c = *(float *)(DAT_005a08e0 + 0x18);
              }
              else {
                local_3c = *(float *)(DAT_005a08e0 + 0x14);
              }
              if (((*(int *)(param_1 + 0x20) != 0) && (cVar3 = FUN_0045a780(), cVar3 != '\0')) &&
                 (*(int *)(local_48 + 0x2c) == *(int *)(*(int *)(param_1 + 0x20) + 0x28))) {
                iVar8 = FUN_00459d60();
                iVar9 = FUN_0045bc70(*(undefined4 *)(iVar8 + 0xc));
                iVar5 = DAT_0059edbc;
                *(int *)(iVar8 + 0x14) = *(int *)(iVar8 + 0x14) + iVar9 * (int)local_3c;
                if (iVar5 != 0) {
                  FUN_00480f00(*(undefined4 *)(iVar5 + 300),_DAT_0052c158);
                  param_1 = local_7c;
                }
              }
              *(float *)(local_70 + 0x28) = local_44;
              *(char *)(local_70 + 0x68) = local_35;
              if (local_35 != '\0') {
                *(undefined4 *)(local_70 + 0xbc) = *(undefined4 *)(local_80 + 0xc + (int)local_94);
                *(undefined4 *)(local_70 + 0xc0) = *(undefined4 *)(local_80 + 0x10 + (int)local_94);
              }
            }
          }
          local_80 = local_80 + 0x14;
          local_78 = local_78 + 1;
        } while (local_78 < (uint)(local_a0 - (int)local_a4 >> 2));
      }
      uVar7 = *(undefined4 *)(param_1 + 0x28);
      iVar5 = FUN_0043a940(uVar7);
      if (0.0 < *(float *)(iVar5 + 0x164)) {
        iVar5 = FUN_0043a940(uVar7);
        local_60 = *(undefined4 *)(iVar5 + 0x164);
        iVar5 = FUN_004f30a0();
        iVar5 = FUN_004490e0(-iVar5);
        *(int *)(iVar6 + 0x28) = *(int *)(iVar6 + 0x28) + iVar5;
      }
      iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
      if (0.0 < *(float *)(iVar5 + 0x178)) {
        iVar5 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        local_60 = *(undefined4 *)(iVar5 + 0x178);
        uVar7 = FUN_004f30a0();
        iVar5 = FUN_004490e0(uVar7);
        *(int *)(iVar6 + 0x28) = *(int *)(iVar6 + 0x28) + iVar5;
        if (0 < iVar5) {
          iVar6 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
          iVar6 = FUN_00401ba0(0,*(undefined4 *)(iVar6 + 0x1c),"paladin",7);
          if (iVar6 == 0) {
            FUN_00402b70(0);
          }
        }
      }
      if (2 < local_84) {
        FUN_00402b70(0);
      }
      FUN_0044e890(local_50,0);
      if (local_94 != (void *)0x0) {
        operator_delete(local_94);
      }
      local_94 = (void *)0x0;
      local_90 = 0;
      local_8c = 0;
      if (local_a4 != (void *)0x0) {
        operator_delete(local_a4);
      }
    }
  }
LAB_00447f7c:
  *unaff_FS_OFFSET = local_10;
  __security_check_cookie(local_18 ^ (uint)&stack0xfffffffc);
  return;
}



// ==== 00449820  FUN_00449820  size=5850 ====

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



// ==== 0044b530  FUN_0044b530  size=325 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 FUN_0044b530(int param_1)

{
  undefined4 uVar1;
  char cVar2;
  int in_EAX;
  int iVar3;
  int iVar4;
  uint uVar5;
  uint uVar6;
  uint uVar7;
  uint uVar8;
  int iVar9;
  
  iVar3 = FUN_0043a940(*(undefined4 *)(in_EAX + 0x28));
  iVar3 = *(int *)(iVar3 + 0x204);
  iVar9 = *(int *)(param_1 + 0x24);
  iVar4 = *(int *)(in_EAX + 0x20);
  if (((iVar9 < 0) || (*(int *)(iVar4 + 0x44) - *(int *)(iVar4 + 0x40) >> 2 <= iVar9)) ||
     (iVar9 = *(int *)(*(int *)(iVar4 + 0x40) + iVar9 * 4), iVar9 == 0)) {
    iVar9 = 10000000;
  }
  else if (*(int *)(iVar9 + 0x44) == *(int *)(in_EAX + 0x44)) {
    uVar8 = *(int *)(iVar9 + 0x48) - *(int *)(in_EAX + 0x48);
    uVar5 = *(int *)(iVar9 + 0x4c) - *(int *)(in_EAX + 0x4c);
    uVar6 = (int)uVar5 >> 0x1f;
    uVar7 = (int)uVar8 >> 0x1f;
    iVar9 = ((uVar5 ^ uVar6) - uVar6) + ((uVar8 ^ uVar7) - uVar7);
  }
  else {
    iVar9 = 10000000;
  }
  iVar4 = FUN_0044dff0(in_EAX);
  if (((iVar9 <= iVar4) || (*(int *)(iVar3 + 0x1c) < iVar9)) &&
     (cVar2 = FUN_00445ba0(), cVar2 == '\0')) {
    if (((*(int *)(iVar3 + 0x48) < 1) || (cVar2 = FUN_0044e610(_DAT_0052c158), cVar2 != '\0')) &&
       (((*(char *)(iVar3 + 0x74) == '\0' || (cVar2 = FUN_0044e610(_DAT_0052c158), cVar2 == '\0'))
        && ((*(float *)(iVar3 + 0x5c) <= 0.0 || (*(int *)(param_1 + 0x30) != 9)))))) {
      uVar1 = *(undefined4 *)(in_EAX + 0x28);
      iVar3 = FUN_0043a940(uVar1);
      if (((*(int *)(iVar3 + 0x16c) < 0) &&
          (iVar3 = FUN_0043a940(uVar1), (*(byte *)(iVar3 + 0x19e) & 1) == 0)) ||
         (*(int *)(param_1 + 0x30) != 9)) {
        return 0;
      }
    }
    return 1;
  }
  return 4;
}



// ==== 0044d140  FUN_0044d140  size=1159 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 __thiscall FUN_0044d140(int param_1,int param_2)

{
  char cVar1;
  float fVar2;
  int *piVar3;
  int *piVar4;
  uint uVar5;
  int iVar6;
  int iVar7;
  undefined4 *puVar8;
  undefined4 **ppuVar9;
  int *piVar10;
  undefined4 uVar11;
  uint uVar12;
  undefined4 *puVar13;
  undefined4 unaff_EBX;
  int *unaff_FS_OFFSET;
  undefined4 uStack_3c;
  int local_38;
  float local_34;
  undefined4 *local_30;
  undefined4 *puStack_2c;
  void *pvStack_28;
  int iStack_24;
  undefined4 uStack_20;
  int local_14;
  undefined1 *puStack_10;
  undefined4 uStack_c;
  
  uStack_c = 0xffffffff;
  puStack_10 = &LAB_004f9528;
  local_14 = *unaff_FS_OFFSET;
  uVar5 = DAT_00590580 ^ (uint)&stack0xffffffb8;
  *unaff_FS_OFFSET = (int)&local_14;
  iVar6 = FUN_0043a940(*(undefined4 *)(param_2 + 0x28));
  iVar6 = *(int *)(iVar6 + 0x140);
  if (param_1 != 0) {
    uVar11 = *(undefined4 *)(param_1 + 0x28);
    iVar7 = FUN_0043a940(uVar11);
    if (iVar7 != 0) {
      iVar7 = FUN_0043a940(uVar11);
      uStack_3c = CONCAT13(1,(undefined3)uStack_3c);
      if ((*(byte *)(iVar7 + 0x199) & 4) != 0) goto LAB_0044d1aa;
    }
  }
  uStack_3c = uStack_3c & 0xffffff;
LAB_0044d1aa:
  local_38 = iVar6 + *(int *)(param_2 + 100) * 0x32;
  iVar6 = FUN_00479050(uVar5);
  if ((*(int *)(*(int *)(param_2 + 0x20) + 0x9c) == *(int *)(param_2 + 0x44)) &&
     (*(int *)(iVar6 + 0x20) != 0)) {
    iVar6 = FUN_0043a940(*(undefined4 *)(param_2 + 0x28));
    local_30 = *(undefined4 **)(iVar6 + 0x15c);
    FUN_0048b1e0(0,&local_38,local_30);
  }
  if (*(int *)(param_2 + 0x50) != 0) {
    iVar7 = 0;
    local_34 = 0.0;
    iVar6 = (**(code **)(**(int **)(param_2 + 0x50) + 0x48))();
    if (0 < iVar6) {
      do {
        iVar6 = (**(code **)(**(int **)(param_2 + 0x50) + 0x4c))(iVar7);
        if (iVar6 != 0) {
          fVar2 = *(float *)(iVar6 + 0x28);
          local_34 = fVar2;
          FUN_0043ab00();
          if (local_30 == DAT_0059f370) {
            if (((int)fVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= (int)fVar2))
            goto LAB_0044d306;
            iVar6 = *(int *)(DAT_0059f35c + (int)fVar2 * 4);
          }
          else {
            iVar6 = *(int *)(DAT_0059f35c + local_30[4] * 4);
          }
          if (((iVar6 != 0) && (*(int *)(iVar6 + 8) - 1U < 2)) && (*(int *)(iVar6 + 0x1fc) != 0)) {
            local_34 = (float)(int)uStack_3c;
            FUN_0048ce00(0x3f800000);
            uStack_3c = FUN_004f30a0();
            if ((char)((uint)unaff_EBX >> 0x18) == '\0') {
              local_34 = (float)(int)uStack_3c;
              FUN_0048ce00(0x3f800000);
              uStack_3c = FUN_004f30a0();
            }
          }
        }
LAB_0044d306:
        iVar7 = local_38 + 1;
        local_38 = iVar7;
        iVar6 = (**(code **)(**(int **)(param_2 + 0x50) + 0x48))();
      } while (iVar7 < iVar6);
    }
  }
  FUN_00447b90(param_2,2,&local_38);
  iVar6 = *(int *)(param_2 + 0x28);
  cVar1 = *(char *)((int)DAT_0059f370[1] + 0x15);
  puVar8 = (undefined4 *)DAT_0059f370[1];
  puStack_2c = DAT_0059f370;
  while (puVar13 = puVar8, cVar1 == '\0') {
    if ((int)puVar13[3] < iVar6) {
      puVar8 = (undefined4 *)puVar13[2];
      puVar13 = puStack_2c;
    }
    else {
      puVar8 = (undefined4 *)*puVar13;
    }
    cVar1 = *(char *)((int)puVar8 + 0x15);
    puStack_2c = puVar13;
  }
  if ((puStack_2c == DAT_0059f370) || (iVar6 < (int)puStack_2c[3])) {
    local_30 = DAT_0059f370;
    ppuVar9 = &local_30;
  }
  else {
    ppuVar9 = &puStack_2c;
  }
  if (*ppuVar9 == DAT_0059f370) {
    if ((iVar6 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar6)) {
      iVar6 = 0;
    }
    else {
      iVar6 = *(int *)(DAT_0059f35c + iVar6 * 4);
    }
  }
  else {
    iVar6 = *(int *)(DAT_0059f35c + (*ppuVar9)[4] * 4);
  }
  puVar8 = *(undefined4 **)(iVar6 + 0x204);
  uVar5 = 0;
  local_30 = puVar8;
  iVar6 = FUN_0044dbf0(param_2,0);
  if (iVar6 < 1) {
    local_34 = 0.0;
  }
  else {
    puStack_2c = *(undefined4 **)(param_2 + 0x38);
    local_34 = (float)(int)puStack_2c;
    puStack_2c = (undefined4 *)FUN_0044dbf0(param_2,0);
    local_34 = local_34 / (float)(int)puStack_2c;
  }
  if (local_34 < (float)puVar8[0x1f]) {
    local_38 = FUN_004f30a0();
  }
  pvStack_28 = (void *)0x0;
  iStack_24 = 0;
  uStack_20 = 0;
  uStack_c = 0;
  FUN_00445cd0(param_2,0xffffffff,0);
  local_34 = -NAN;
  uVar12 = iStack_24 - (int)pvStack_28 >> 2;
  if (uVar12 != 0) {
    iVar6 = *(int *)(param_2 + 0x20);
    do {
      iVar7 = *(int *)((int)pvStack_28 + uVar5 * 4);
      if ((((-1 < iVar7) && (iVar7 < *(int *)(iVar6 + 0x44) - *(int *)(iVar6 + 0x40) >> 2)) &&
          (iVar7 = *(int *)(*(int *)(iVar6 + 0x40) + iVar7 * 4), iVar7 != 0)) &&
         (((*(int *)(iVar7 + 0x30) != 10 && (*(int *)(iVar7 + 0x30) != 9)) &&
          (*(int *)(param_2 + 0x2c) != *(int *)(iVar7 + 0x2c))))) {
        local_34 = (float)((int)local_34 + 1);
      }
      uVar5 = uVar5 + 1;
    } while (uVar5 < uVar12);
    puVar8 = local_30;
    if (0 < (int)local_34) {
      local_38 = local_38 + local_30[0x16] * (int)local_34;
    }
  }
  if (0.0 < (float)puVar8[0x20]) {
    iVar6 = FUN_0044dbf0(param_2,0);
    if (iVar6 < 1) {
      local_30 = (undefined4 *)0x0;
    }
    else {
      puStack_2c = *(undefined4 **)(param_2 + 0x38);
      local_30 = (undefined4 *)(float)(int)puStack_2c;
      puStack_2c = (undefined4 *)FUN_0044dbf0(param_2,0);
      local_30 = (undefined4 *)((float)local_30 / (float)(int)puStack_2c);
    }
    local_38 = FUN_004f30a0();
  }
  if (0 < (int)puVar8[0x29]) {
    iVar6 = *(int *)(param_2 + 0x20);
    piVar3 = *(int **)(iVar6 + 0x54);
    iVar7 = 0;
    piVar4 = *(int **)(iVar6 + 0x50);
    for (piVar10 = piVar4; (piVar10 != piVar3 && (*piVar10 != *(int *)(iVar6 + 0x60)));
        piVar10 = piVar10 + 1) {
    }
    if (piVar10 == piVar4) {
      iVar7 = 0;
    }
    else {
      piVar10 = piVar10 + -1;
      if (piVar10 != piVar3) {
        iVar7 = 0;
        do {
          iVar6 = *piVar10;
          if ((iVar6 != 0) &&
             (((*(int *)(iVar6 + 0x20) != 4 || (*(int *)(iVar6 + 0x1c) != *(int *)(param_2 + 0x24)))
              || (iVar7 = iVar7 + 1, piVar10 == piVar4)))) break;
          piVar10 = piVar10 + -1;
        } while (piVar10 != piVar3);
      }
    }
    local_38 = local_38 + puVar8[0x29] * iVar7;
  }
  puStack_2c = (undefined4 *)((float)local_38 / (float)_DAT_0052c258 + (float)_DAT_0052c130);
  FUN_00436ff0(puStack_2c);
  uVar11 = FUN_004f30a0();
  if (pvStack_28 != (void *)0x0) {
    operator_delete(pvStack_28);
  }
  *unaff_FS_OFFSET = local_14;
  return uVar11;
}



// ==== 0044e760  FUN_0044e760  size=216 ====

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



// ==== 0044eb30  FUN_0044eb30  size=1454 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

int __thiscall FUN_0044eb30(int param_1,int *param_2,int param_3,undefined4 *param_4,int param_5)

{
  undefined4 uVar1;
  bool bVar2;
  bool bVar3;
  undefined4 *puVar4;
  int *piVar5;
  char cVar6;
  uint uVar7;
  int iVar8;
  uint uVar9;
  int *piVar10;
  int iVar11;
  uint uVar12;
  int *piVar13;
  int *unaff_FS_OFFSET;
  undefined4 local_74;
  undefined4 local_70;
  int local_6c;
  undefined4 local_68;
  undefined4 local_64;
  int local_60;
  int local_5c;
  int local_58;
  int local_54;
  int local_50;
  void *local_4c;
  int local_48;
  undefined4 local_44;
  undefined4 *local_3c;
  int *local_38;
  int *local_34;
  undefined4 local_30;
  undefined4 local_2c;
  undefined4 local_28;
  int local_24;
  undefined4 local_20;
  uint local_1c;
  int local_18;
  int local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  piVar5 = param_2;
  local_8 = 0xffffffff;
  puStack_c = &LAB_004f9500;
  local_10 = *unaff_FS_OFFSET;
  uVar7 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  local_14 = param_1;
  iVar8 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_18 = *(int *)(iVar8 + 0x204);
  if ((param_3 == 0) || (local_18 == 0)) {
    *unaff_FS_OFFSET = local_10;
    return 0;
  }
  iVar11 = *(int *)(local_18 + 0x30) - param_5;
  iVar8 = param_2[1] - *param_2 >> 0x1f;
  uVar12 = 0;
  if ((param_2[1] - *param_2) / 0x14 + iVar8 != iVar8) {
    param_2 = (int *)*param_2;
    do {
      if (*param_2 == param_3) {
        *(undefined4 **)(uVar12 * 0x14 + 0xc + *piVar5) = param_4;
        *(int *)(*piVar5 + 0x10 + uVar12 * 0x14) = iVar11;
        goto LAB_0044ebff;
      }
      param_2 = param_2 + 5;
      uVar12 = uVar12 + 1;
    } while (uVar12 < (uint)((piVar5[1] - *piVar5) / 0x14));
  }
  local_58 = _DAT_005908d4;
  local_60 = param_3;
  local_5c = 1000;
  local_54 = (int)param_4;
  local_50 = iVar11;
  FUN_00450ff0(uVar7);
LAB_0044ebff:
  bVar3 = false;
  cVar6 = FUN_0044bb70(param_3,7);
  if ((cVar6 != '\0') && (*(int *)(param_3 + 0x2c) != *(int *)(local_14 + 0x2c))) {
    bVar3 = true;
  }
  if ((*(int *)(local_18 + 0x2c) < 1) || (param_5 < 1)) {
    bVar3 = true;
  }
  local_24 = *(int *)*piVar5;
  if (local_24 == 0) {
    bVar3 = true;
  }
  iVar8 = *(int *)(param_3 + 0x24);
  iVar11 = *(int *)(local_14 + 0x20);
  if (((-1 < iVar8) && (iVar8 < *(int *)(iVar11 + 0x44) - *(int *)(iVar11 + 0x40) >> 2)) &&
     (iVar8 = *(int *)(*(int *)(iVar11 + 0x40) + iVar8 * 4), iVar8 != 0)) {
    if (*(int *)(local_14 + 0x2c) != *(int *)(iVar8 + 0x2c)) {
      bVar2 = true;
      goto LAB_0044ecb9;
    }
    uVar1 = *(undefined4 *)(iVar8 + 0x28);
    iVar8 = FUN_0043a940(uVar1);
    if ((iVar8 != 0) && (iVar8 = FUN_0043a940(uVar1), (*(byte *)(iVar8 + 0x19d) & 0x80) != 0)) {
      bVar2 = true;
      goto LAB_0044ecb9;
    }
  }
  bVar2 = false;
LAB_0044ecb9:
  bVar2 = !bVar2;
  if ((bVar2) || ((*(int *)(param_3 + 0x30) != 10 && (*(int *)(param_3 + 0x30) != 9)))) {
    if (!bVar3) {
      local_4c = (void *)0x0;
      local_48 = 0;
      local_44 = 0;
      local_8 = 0;
      local_30 = *(undefined4 *)(param_3 + 0x4c);
      local_34 = *(int **)(param_3 + 0x48);
      local_20 = 0;
      local_1c = 0;
      local_2c = 0;
      local_28 = 0;
      (**(code **)(**(int **)(local_14 + 0x44) + 0x68))
                (&local_4c,&local_34,*(undefined4 *)(local_18 + 0x2c),
                 *(undefined1 *)(local_18 + 0x52),&local_2c,&local_20);
      local_3c = (undefined4 *)0x0;
      local_38 = (int *)0x0;
      local_34 = (int *)0x0;
      local_8 = CONCAT31(local_8._1_3_,1);
      local_1c = 0;
      if (local_48 - (int)local_4c >> 2 != 0) {
        do {
          iVar8 = *(int *)((int)local_4c + local_1c * 4);
          iVar11 = *(int *)(local_14 + 0x20);
          piVar10 = local_38;
          if (((-1 < iVar8) && (iVar8 < *(int *)(iVar11 + 0x44) - *(int *)(iVar11 + 0x40) >> 2)) &&
             (iVar8 = *(int *)(*(int *)(iVar11 + 0x40) + iVar8 * 4), iVar8 != 0)) {
            piVar13 = (int *)*piVar5;
            iVar11 = piVar5[1] - (int)piVar13 >> 0x1f;
            uVar7 = 0;
            if ((piVar5[1] - (int)piVar13) / 0x14 + iVar11 != iVar11) {
              do {
                if (*piVar13 == iVar8) goto LAB_0044eed0;
                uVar7 = uVar7 + 1;
                piVar13 = piVar13 + 5;
              } while (uVar7 < (uint)((piVar5[1] - *piVar5) / 0x14));
            }
            local_58 = _DAT_005908d4;
            local_54 = -1;
            local_50 = -1;
            uVar7 = ((int)local_38 - (int)local_3c) / 0x14;
            local_5c = 1000;
            local_60 = iVar8;
            if ((uVar7 != 0) && (uVar12 = 0, uVar7 != 0)) {
              param_4 = local_3c;
              do {
                cVar6 = FUN_0044f0e0(local_14,local_24,param_4,&local_60);
                if (cVar6 != '\0') {
                  if (local_38 == local_34) {
                    if (0xccccccb < uVar7) {
                    /* WARNING: Subroutine does not return */
                      std::_Xlength_error("vector<T> too long");
                    }
                    uVar9 = ((int)local_34 - (int)local_3c) / 0x14;
                    uVar7 = uVar7 + 1;
                    if (uVar9 < uVar7) {
                      if (0xccccccc - (uVar9 >> 1) < uVar9) {
                        uVar9 = 0;
                      }
                      else {
                        uVar9 = uVar9 + (uVar9 >> 1);
                      }
                      if (uVar9 < uVar7) {
                        uVar9 = uVar7;
                      }
                      FUN_00451160(uVar9);
                    }
                  }
                  if (local_38 != (int *)0x0) {
                    *local_38 = local_60;
                    local_38[1] = local_5c;
                    local_38[2] = local_58;
                    local_38[3] = local_54;
                    local_38[4] = local_50;
                  }
                  piVar10 = local_38 + 5;
                  if ((local_3c + ((int)(uVar12 * 0x14) / 0x14) * 5 != local_38) &&
                     (local_38 != piVar10)) {
                    local_38 = piVar10;
                    FUN_00451540(local_3c + ((int)(uVar12 * 0x14) / 0x14) * 5,piVar10);
                    piVar10 = local_38;
                  }
                  goto LAB_0044eed0;
                }
                param_4 = param_4 + 5;
                uVar12 = uVar12 + 1;
              } while (uVar12 < uVar7);
            }
            local_6c = _DAT_005908d4;
            local_68 = 0xffffffff;
            local_64 = 0xffffffff;
            local_74 = 0;
            local_70 = 1000;
            cVar6 = FUN_0044f0e0(local_14,local_24,&local_74,&local_60);
            piVar10 = local_38;
            if (cVar6 != '\0') {
              FUN_00450ff0();
              piVar10 = local_38;
            }
          }
LAB_0044eed0:
          local_38 = piVar10;
          local_1c = local_1c + 1;
        } while (local_1c < (uint)(local_48 - (int)local_4c >> 2));
      }
      iVar8 = ((int)local_38 - (int)local_3c) / 0x14;
      if (iVar8 != 0) {
        param_5 = param_5 + -1;
      }
      puVar4 = local_3c;
      if (*(int *)(local_18 + 0x3c) < iVar8) {
        iVar8 = *(int *)(local_18 + 0x3c);
      }
      for (; iVar8 != 0; iVar8 = iVar8 + -1) {
        FUN_0044eb30(piVar5,*puVar4,*(undefined4 *)(param_3 + 0x24),param_5);
        puVar4 = puVar4 + 5;
      }
      if (((((bVar2) &&
            (iVar11 = piVar5[1] - *piVar5, iVar8 = iVar11 >> 0x1f, iVar11 / 0x14 + iVar8 != iVar8))
           && (iVar8 = *(int *)(piVar5[1] + -0x14), iVar8 != 0)) &&
          ((iVar11 = FUN_0044dbf0(iVar8,0), 0 < iVar11 &&
           (iVar11 = *(int *)(iVar8 + 0x38), iVar8 = FUN_0044dbf0(iVar8,0),
           (float)iVar11 / (float)iVar8 == 1.0)))) && (*piVar5 != piVar5[1])) {
        piVar5[1] = piVar5[1] + -0x14;
      }
      iVar8 = piVar5[1];
      iVar11 = *piVar5;
      if (local_3c != (undefined4 *)0x0) {
        operator_delete(local_3c);
      }
      if (local_4c != (void *)0x0) {
        operator_delete(local_4c);
      }
      *unaff_FS_OFFSET = local_10;
      return (iVar8 - iVar11) / 0x14;
    }
    if ((bVar2) &&
       (iVar8 = piVar5[1] - *piVar5 >> 0x1f, (piVar5[1] - *piVar5) / 0x14 + iVar8 != iVar8)) {
      FUN_0044f3e0();
    }
  }
  iVar8 = piVar5[1];
  iVar11 = *piVar5;
  *unaff_FS_OFFSET = local_10;
  return (iVar8 - iVar11) / 0x14;
}



// ==== 0044fd00  FUN_0044fd00  size=347 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0044fd00(void)

{
  int iVar1;
  int iVar2;
  int in_EAX;
  int iVar3;
  undefined4 local_14;
  int local_10;
  undefined4 local_c;
  uint local_8;
  
  iVar3 = FUN_0043a940(*(undefined4 *)(in_EAX + 0x28));
  iVar3 = *(int *)(iVar3 + 0x204);
  if ((iVar3 != 0) && (*(int *)(iVar3 + 0x18) != 0)) {
    if ((_DAT_005a3198 & 1) == 0) {
      _DAT_005a3198 = _DAT_005a3198 | 1;
      DAT_005a3188 = 0;
      DAT_005a318c = 0;
      _DAT_005a3190 = 0;
      _atexit((_func_4879 *)&LAB_0050b400);
    }
    if (DAT_005a3188 != DAT_005a318c) {
      local_8 = DAT_005a3188;
      memmove((void *)DAT_005a3188,(void *)DAT_005a318c,0);
      DAT_005a318c = local_8;
    }
    local_14 = 0;
    local_10 = 0;
    local_c = 0;
    local_8 = 0;
    (**(code **)(**(int **)(in_EAX + 0x44) + 0x68))
              (&DAT_005a3188,in_EAX + 0x48,*(undefined4 *)(iVar3 + 0x18),
               *(undefined1 *)(iVar3 + 0x52),&local_c,&local_14);
    local_10 = *(int *)(*(int *)(in_EAX + 0x20) + 0x60);
    if ((local_10 != 0) &&
       (local_8 = 0, iVar3 = DAT_005a3188, DAT_005a318c - DAT_005a3188 >> 2 != 0)) {
      do {
        iVar1 = *(int *)(iVar3 + local_8 * 4);
        iVar2 = *(int *)(in_EAX + 0x20);
        if ((-1 < iVar1) &&
           (((iVar1 < *(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2 &&
             (iVar1 = *(int *)(*(int *)(iVar2 + 0x40) + iVar1 * 4), iVar1 != 0)) &&
            (*(int *)(iVar1 + 0x2c) != *(int *)(in_EAX + 0x2c))))) {
          iVar3 = FUN_004314e0();
          *(undefined4 *)(iVar3 + 0x18) = *(undefined4 *)(iVar1 + 0x48);
          *(undefined4 *)(iVar3 + 0x1c) = *(undefined4 *)(iVar1 + 0x4c);
          FUN_00450a60(in_EAX,0);
          *(undefined4 *)(iVar3 + 0x20) = *(undefined4 *)(iVar1 + 0x48);
          *(undefined4 *)(iVar3 + 0x24) = *(undefined4 *)(iVar1 + 0x4c);
          iVar3 = DAT_005a3188;
        }
        local_8 = local_8 + 1;
      } while (local_8 < (uint)(DAT_005a318c - iVar3 >> 2));
    }
  }
  return;
}



// ==== 00450a60  FUN_00450a60  size=179 ====

void FUN_00450a60(int param_1,undefined4 param_2)

{
  int iVar1;
  int unaff_ESI;
  int unaff_EDI;
  int local_14;
  int local_10;
  int local_c;
  int local_8;
  
  if ((unaff_ESI != 0) && (param_1 != 0)) {
    iVar1 = FUN_0043a940(*(undefined4 *)(unaff_EDI + 0x28));
    local_8 = *(int *)(iVar1 + 0x204);
    if (local_8 != 0) {
      local_c = FUN_0043a940(*(undefined4 *)(unaff_ESI + 0x28));
      if (local_c != 0) {
        local_14 = *(int *)(unaff_ESI + 0x48) - *(int *)(unaff_EDI + 0x48);
        local_10 = *(int *)(unaff_ESI + 0x4c) - *(int *)(unaff_EDI + 0x4c);
        if (*(char *)(local_8 + 0x72) != '\0') {
          local_14 = *(int *)(unaff_ESI + 0x48) - *(int *)(param_1 + 0x48);
          local_10 = *(int *)(unaff_ESI + 0x4c) - *(int *)(param_1 + 0x4c);
        }
        if ((((*(byte *)(local_c + 0x19d) & 2) != 0) && (local_14 == 0)) && (local_10 == 0)) {
          local_14 = *(int *)(unaff_ESI + 0x48) - *(int *)(unaff_EDI + 0x48);
          local_10 = *(int *)(unaff_ESI + 0x4c) - *(int *)(unaff_EDI + 0x4c);
        }
        FUN_00450b20(unaff_EDI,unaff_ESI,param_1,&local_14,param_2);
      }
    }
  }
  return;
}



// ==== 00450b20  FUN_00450b20  size=531 ====

void FUN_00450b20(int param_1,int param_2,undefined4 param_3,uint *param_4,char param_5)

{
  bool bVar1;
  bool bVar2;
  char cVar3;
  int iVar4;
  uint uVar5;
  int iVar6;
  int iVar7;
  uint local_28;
  int local_20;
  int local_1c;
  int local_18;
  int local_14;
  int local_10;
  int local_c;
  
  iVar4 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  iVar4 = *(int *)(iVar4 + 0x204);
  if ((iVar4 != 0) &&
     (local_10 = iVar4, local_c = FUN_0043a940(*(undefined4 *)(param_2 + 0x28)), local_c != 0)) {
    if (((*(int *)(iVar4 + 0x14) == 0) || (param_5 != '\0')) ||
       ((*(char *)(iVar4 + 0x71) != '\0' && (iVar4 = FUN_0044e6e0(1), iVar4 < 2)))) {
      bVar1 = false;
    }
    else {
      bVar1 = true;
    }
    if ((((*(byte *)(local_c + 0x19d) & 2) == 0) || (*(int *)(param_2 + 0x30) == 10)) ||
       (*(int *)(param_2 + 0x30) == 9)) {
      bVar2 = false;
    }
    else {
      bVar2 = true;
    }
    if (((bVar1) || (bVar2)) && ((*(byte *)(local_c + 0x198) & 0x80) != 0)) {
      local_28 = *param_4;
      uVar5 = param_4[1];
      if ((bVar1) && (*(int *)(local_10 + 0x14) < 0)) {
        local_28 = -local_28;
        uVar5 = -uVar5;
      }
      if (local_28 != 0) {
        local_28 = (int)local_28 /
                   (int)((local_28 ^ (int)local_28 >> 0x1f) - ((int)local_28 >> 0x1f));
      }
      iVar4 = 0;
      if (uVar5 != 0) {
        iVar4 = (int)uVar5 / (int)((uVar5 ^ (int)uVar5 >> 0x1f) - ((int)uVar5 >> 0x1f));
      }
      local_20 = *(int *)(param_2 + 0x48) + local_28;
      local_1c = *(int *)(param_2 + 0x4c) + iVar4;
      local_18 = -1;
      local_14 = -1;
      uVar5 = (int)*(uint *)(local_10 + 0x14) >> 0x1f;
      iVar7 = (*(uint *)(local_10 + 0x14) ^ uVar5) - uVar5;
      if (((*(byte *)(local_c + 0x19d) & 2) != 0) && (iVar7 < 1)) {
        iVar7 = 1;
      }
      iVar6 = 0;
      if (0 < iVar7) {
        do {
          cVar3 = (**(code **)(**(int **)(param_2 + 0x44) + 0x8c))
                            (*(undefined4 *)(param_2 + 0x24),&local_20);
          if (cVar3 == '\0') break;
          local_18 = local_20;
          local_14 = local_1c;
          local_20 = local_20 + local_28;
          local_1c = local_1c + iVar4;
          iVar6 = iVar6 + 1;
        } while (iVar6 < iVar7);
      }
      FUN_00479050();
      iVar4 = FUN_0048b180();
      if ((iVar4 != 0) && (*(int *)(iVar4 + 0xc) == 4)) {
        iVar4 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
        iVar4 = FUN_00401ba0(0,*(undefined4 *)(iVar4 + 0x1c),"impaler",7);
        if (iVar4 == 0) {
          if ((local_18 == -1) && (local_14 == -1)) {
            return;
          }
          FUN_00402b70(0);
        }
      }
      if ((-1 < local_18) && (-1 < local_14)) {
        (**(code **)(**(int **)(param_2 + 0x44) + 0x94))(*(undefined4 *)(param_2 + 0x24),&local_18);
        FUN_0044e9b0(param_2,1);
      }
    }
  }
  return;
}



// ==== 004751d0  FUN_004751d0  size=108 ====

void __fastcall FUN_004751d0(int param_1)

{
  undefined4 *in_EAX;
  
  *(undefined4 *)(param_1 + 0x1e4) = *in_EAX;
  *(undefined4 *)(param_1 + 0x1e8) = in_EAX[1];
  *(undefined4 *)(param_1 + 0x1ec) = in_EAX[2];
  *(undefined4 *)(param_1 + 0x1f0) = in_EAX[3];
  *(undefined4 *)(param_1 + 500) = in_EAX[4];
  *(undefined4 *)(param_1 + 0x1f8) = in_EAX[5];
  *(undefined4 *)(param_1 + 0x1fc) = in_EAX[6];
  *(undefined4 *)(param_1 + 0x200) = in_EAX[7];
  *(undefined4 *)(param_1 + 0x204) = in_EAX[8];
  *(undefined4 *)(param_1 + 0x208) = in_EAX[9];
  *(undefined4 *)(param_1 + 0x20c) = in_EAX[10];
  *(undefined4 *)(param_1 + 0x210) = in_EAX[0xb];
  return;
}



// ==== 00475f10  FUN_00475f10  size=3513 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void __thiscall FUN_00475f10(CCSprite *param_1,undefined4 param_2,undefined4 param_3)

{
  uint *puVar1;
  CCTexture2D CVar2;
  uint *puVar3;
  uint *puVar4;
  undefined1 *puVar5;
  undefined1 *puVar6;
  CCTexture2D **ppCVar7;
  CCTexture2D **ppCVar8;
  char cVar9;
  char *pcVar10;
  CCSprite *pCVar11;
  CCDirector *this;
  undefined4 uVar12;
  CCTextureCache *this_00;
  int iVar13;
  uint uVar14;
  int iVar15;
  int *piVar16;
  CCTexture2D *pCVar17;
  CCObject *this_01;
  CCAction *pCVar18;
  int *piVar19;
  CCSprite *this_02;
  uint uVar20;
  int iVar21;
  CCTexture2D *pCVar22;
  CCTexture2D *pCVar23;
  void *pvVar24;
  int *unaff_ESI;
  CCSprite *pCVar25;
  int *unaff_FS_OFFSET;
  float *pfVar26;
  uint uStack_e4;
  CCTexture2D *local_d4 [2];
  int *local_cc;
  CCSprite *local_c8;
  CCTexture2D *pCStack_c4;
  int iStack_c0;
  CCSprite *pCStack_bc;
  void *pvStack_b8;
  int local_b4;
  void *pvStack_b0;
  int iStack_ac;
  undefined1 auStack_a8 [8];
  float fStack_a0;
  undefined4 uStack_9c;
  float local_94;
  float local_90 [2];
  CCPoint aCStack_88 [8];
  CCPoint aCStack_80 [8];
  CCPoint aCStack_78 [8];
  CCPoint aCStack_70 [4];
  void *pvStack_6c;
  undefined4 uStack_5c;
  uint uStack_58;
  undefined4 uStack_54;
  undefined4 uStack_50;
  undefined4 uStack_4c;
  undefined4 uStack_48;
  undefined4 uStack_44;
  undefined4 uStack_40;
  undefined4 uStack_3c;
  undefined4 uStack_38;
  undefined4 uStack_34;
  undefined4 uStack_30;
  undefined4 uStack_2c;
  undefined4 uStack_28;
  undefined4 uStack_24;
  undefined4 uStack_20;
  uint local_1c;
  undefined1 uStack_18;
  int local_14;
  undefined1 *puStack_10;
  undefined4 uStack_c;
  
  uStack_c = 0xffffffff;
  puStack_10 = &LAB_00502ce1;
  local_14 = *unaff_FS_OFFSET;
  local_1c = DAT_00590580 ^ (uint)local_d4;
  uStack_e4 = DAT_00590580 ^ (uint)&stack0xffffff20;
  *unaff_FS_OFFSET = (int)&local_14;
  local_cc = *(int **)(param_1 + 4);
  local_c8 = param_1;
  if (local_cc != (int *)0x0) {
    FUN_00451a70(param_2,param_3);
    local_b4 = FUN_00479050();
    pcVar10 = (char *)(local_b4 + 4);
    if (0xf < *(uint *)(local_b4 + 0x18)) {
      pcVar10 = *(char **)pcVar10;
    }
    pCVar11 = cocos2d::CCSprite::spriteWithFile(pcVar10);
    pfVar26 = local_90;
    *(CCSprite **)(param_1 + 0x24) = pCVar11;
    this = cocos2d::CCDirector::sharedDirector();
    cocos2d::CCDirector::getWinSize(this);
    pCVar22 = _DAT_0052c1f8;
    local_d4[0] = _DAT_0052c158;
    if (DAT_0059e8bc == 2) {
      pCVar22 = (CCTexture2D *)0x0;
      local_d4[0] = (CCTexture2D *)0x0;
    }
    iVar15 = **(int **)(param_1 + 0x24);
    this_01 = (CCObject *)((float)_DAT_0052c130 * local_94 + (float)local_d4[0]);
    uVar12 = cocos2d::CCPoint::CCPoint
                       ((CCPoint *)&local_b4,(float)this_01,
                        (float)pCVar22 + local_90[0] * (float)_DAT_0052c130);
    (**(code **)(iVar15 + 0x48))(uVar12,pfVar26);
    cocos2d::CCObject::retain(*(CCObject **)(param_1 + 0x24));
    (**(code **)(*DAT_0059edbc + 0xec))(*(undefined4 *)(param_1 + 0x24),0xfffffff6);
    FUN_00451be0(param_1);
    iVar15 = local_cc[0xb];
    iVar13 = local_cc[10];
    pCStack_c4 = (CCTexture2D *)(iVar15 * iVar13);
    FUN_0049b000();
    cocos2d::CCPoint::CCPoint(aCStack_78);
    cocos2d::CCPoint::CCPoint(aCStack_88);
    cocos2d::CCPoint::CCPoint(aCStack_70);
    cocos2d::CCPoint::CCPoint(aCStack_80);
    pcVar10 = "MovementGrid.png";
    this_00 = cocos2d::CCTextureCache::sharedTextureCache();
    local_d4[0] = cocos2d::CCTextureCache::addImage(this_00,pcVar10);
    iVar21 = 0;
    if (0 < iVar15 * iVar13) {
      do {
        local_d4[1] = (CCTexture2D *)(iVar21 / local_cc[10]);
        pvStack_b8 = operator_new(0x220);
        pCVar11 = (CCSprite *)0x0;
        uStack_c = 0;
        if (pvStack_b8 != (void *)0x0) {
          pCVar11 = (CCSprite *)FUN_00475050(pvStack_b8);
        }
        uStack_c = 0xffffffff;
        cocos2d::CCSprite::initWithTexture(pCVar11,local_d4[0]);
        (**(code **)(*(int *)(pCVar11 + 0x108) + 0xc))(0);
        (**(code **)(*(int *)pCVar11 + 0x78))(0);
        (**(code **)(*(int *)pCVar11 + 0xa8))(0);
        (**(code **)(*DAT_0059edbc + 0xec))(pCVar11,9);
        pCVar25 = local_c8;
        FUN_00451ae0(local_d4[1]);
        *(undefined4 *)(pCVar11 + 0x1e4) = uStack_4c;
        *(undefined4 *)(pCVar11 + 0x1e8) = uStack_48;
        *(undefined4 *)(pCVar11 + 0x1ec) = uStack_44;
        *(undefined4 *)(pCVar11 + 0x1f0) = uStack_40;
        *(undefined4 *)(pCVar11 + 500) = uStack_3c;
        *(undefined4 *)(pCVar11 + 0x1f8) = uStack_38;
        *(undefined4 *)(pCVar11 + 0x1fc) = uStack_34;
        *(undefined4 *)(pCVar11 + 0x200) = uStack_30;
        *(undefined4 *)(pCVar11 + 0x204) = uStack_2c;
        *(undefined4 *)(pCVar11 + 0x208) = uStack_28;
        *(undefined4 *)(pCVar11 + 0x20c) = uStack_24;
        *(undefined4 *)(pCVar11 + 0x210) = uStack_20;
        *(CCSprite **)(*(int *)(pCVar25 + 0x38) + iVar21 * 4) = pCVar11;
        iVar21 = iVar21 + 1;
      } while (iVar21 < (int)pCStack_c4);
    }
    pvVar24 = *(void **)(local_b4 + 0x20);
    pvStack_b8 = pvVar24;
    if (pvVar24 != (void *)0x0) {
      local_d4[1] = (CCTexture2D *)0x0;
      iVar13 = FUN_0048b2e0();
      iVar15 = DAT_005a0904;
      if (0 < iVar13) {
        do {
          if (((-1 < (int)local_d4[1]) &&
              ((int)local_d4[1] < *(int *)((int)pvVar24 + 8) - *(int *)((int)pvVar24 + 4) >> 2)) &&
             (pCStack_c4 = *(CCTexture2D **)(*(int *)((int)pvVar24 + 4) + (int)local_d4[1] * 4),
             pCStack_c4 != (CCTexture2D *)0x0)) {
            uVar20 = DAT_005a0908 - iVar15 >> 2;
            uVar14 = 0;
            if (uVar20 != 0) {
LAB_00476272:
              if ((*(int *)(iVar15 + uVar14 * 4) == 0) ||
                 (iVar13 = *(int *)(iVar15 + uVar14 * 4),
                 *(int *)(iVar13 + 4) != *(int *)(pCStack_c4 + 0xc))) goto LAB_00476280;
              iStack_c0 = iVar13;
              if (iVar13 != 0) {
                if (*(int *)(iVar13 + 0x1c) != 0) {
                  pCStack_bc = operator_new(0x220);
                  uStack_c = 1;
                  if (pCStack_bc == (CCSprite *)0x0) {
                    pCVar11 = (CCSprite *)0x0;
                  }
                  else {
                    pCVar11 = (CCSprite *)FUN_00475050(pCStack_bc);
                  }
                  uStack_c = 0xffffffff;
                  local_d4[0] = (CCTexture2D *)pCVar11;
                  iVar15 = (**(code **)(*local_cc + 0xec))();
                  if ((iVar15 == 5) && (*(int *)(iStack_c0 + 0x38) != 0)) {
                    pcVar10 = (char *)(iStack_c0 + 0x28);
                  }
                  else {
                    pcVar10 = (char *)(iStack_c0 + 0xc);
                  }
                  if (0xf < *(uint *)(pcVar10 + 0x14)) {
                    pcVar10 = *(char **)pcVar10;
                  }
                  cocos2d::CCSprite::initWithFile(pCVar11,pcVar10);
                  (**(code **)(*(int *)pCVar11 + 0xa8))(0);
                  (**(code **)(*DAT_0059edbc + 0xec))(pCVar11,8);
                  FUN_00451ae0(*(int *)(local_d4[1] + 8));
                  FUN_004751d0();
                  *(undefined4 *)(pCVar11 + 0x1d8) = 1;
                  FUN_004afb30();
                  FUN_004aff20(pCVar11 + 0x1d4);
                  (**(code **)(*(int *)this_01 + 0x38))(&iStack_ac,local_d4[1] + 4,1);
                  fStack_a0 = fStack_a0 - (float)_DAT_0052c268;
                  *(float *)(pCVar11 + 0x214) = fStack_a0;
                  *(undefined4 *)(pCVar11 + 0x218) = uStack_9c;
                  *(undefined4 *)(pCVar11 + 0x21c) = *(undefined4 *)(pCStack_c4 + 0xc);
                  FUN_004363f0();
                  iVar15 = DAT_005a0904;
                }
                pCVar22 = pCStack_c4;
                if (*(int *)(iStack_c0 + 0x54) != 0) {
                  (**(code **)(*local_cc + 0xc0))(0);
                  piVar19 = local_cc;
                  iVar15 = local_cc[0x23];
                  iVar13 = local_cc[0x22];
                  puVar1 = (uint *)(local_cc + 0x22);
                  piVar16 = (int *)FUN_00479100();
                  *piVar16 = iVar15 - iVar13 >> 2;
                  if (*(uint *)(pCStack_c4 + 0x58) < 0x10) {
                    pCVar23 = pCStack_c4 + 0x44;
                  }
                  else {
                    pCVar23 = *(CCTexture2D **)(pCStack_c4 + 0x44);
                  }
                  uStack_58 = 0xf;
                  uStack_5c = 0;
                  pvStack_6c = (void *)((uint)pvStack_6c & 0xffffff00);
                  pCVar17 = pCVar23;
                  do {
                    CVar2 = *pCVar17;
                    pCVar17 = pCVar17 + 1;
                  } while (CVar2 != (CCTexture2D)0x0);
                  FUN_004029a0(pCVar23,(int)pCVar17 - (int)(pCVar23 + 1));
                  puStack_10 = (undefined1 *)0x2;
                  uVar12 = FUN_0049be60();
                  puStack_10 = (undefined1 *)0xffffffff;
                  if (0xf < uStack_58) {
                    operator_delete(pvStack_6c);
                  }
                  this_01 = (CCObject *)FUN_0049a710(uVar12,CONCAT12(DAT_00519e72,DAT_00519e70));
                  cocos2d::CCObject::retain(this_01);
                  iStack_c0 = *DAT_0059edbc;
                  uVar12 = (**(code **)(*(int *)local_d4[1] + 0xa8))(pCVar22 + 4);
                  (**(code **)(pCStack_c4 + 0xec))(this_01,uVar12);
                  puVar3 = (uint *)piVar19[0x23];
                  if (&uStack_e4 < puVar3) {
                    puVar4 = (uint *)*puVar1;
                    if (&uStack_e4 < puVar4) goto LAB_00476569;
                    if (puVar3 == (uint *)piVar19[0x24]) {
                      FUN_00479400();
                    }
                    if ((undefined4 *)piVar19[0x23] != (undefined4 *)0x0) {
                      *(undefined4 *)piVar19[0x23] =
                           *(undefined4 *)(*puVar1 + ((int)&uStack_e4 - (int)puVar4 >> 2) * 4);
                    }
                  }
                  else {
LAB_00476569:
                    if (puVar3 == (uint *)piVar19[0x24]) {
                      FUN_00479400();
                    }
                    if ((undefined4 *)piVar19[0x23] != (undefined4 *)0x0) {
                      *(undefined4 *)piVar19[0x23] = this_01;
                    }
                  }
                  pCVar22 = local_d4[0];
                  piVar19[0x23] = piVar19[0x23] + 4;
                  (**(code **)(*unaff_ESI + 0x38))(auStack_a8,local_d4[0] + 4,1);
                  pvStack_b0 = (void *)((float)pvStack_b0 - (float)_DAT_0052c608);
                  (**(code **)(*(int *)this_01 + 0x48))(&local_b4);
                  pCVar18 = (CCAction *)FUN_004979a0(0,1,0);
                  cocos2d::CCNode::runAction((CCNode *)this_01,pCVar18);
                  iVar15 = DAT_005a0904;
                }
                piVar19 = local_cc;
                if (*(int *)(iStack_c0 + 4) == 7) {
                  pCVar23 = pCVar22 + 4;
                  pCStack_c4 = pCVar23;
                  cVar9 = (**(code **)(*local_cc + 0xc0))(0);
                  piVar16 = local_cc;
                  if (cVar9 == '\0') {
                    iStack_c0 = *(int *)pCVar23;
                    if ((((iStack_c0 < 0) || (iVar15 = *(int *)(pCVar22 + 8), iVar15 < 0)) ||
                        (iVar13 = piVar19[10], iVar13 <= iStack_c0)) || (piVar19[0xb] <= iVar15)) {
                      iStack_c0 = -1;
                    }
                    else {
                      iStack_c0 = iVar13 * iVar15 + iStack_c0;
                    }
                  }
                  else {
                    iStack_c0 = *(int *)(pCVar22 + 8);
                  }
                  iVar15 = local_cc[0x1b];
                  iVar13 = local_cc[0x1a];
                  puVar1 = (uint *)(local_cc + 0x1a);
                  piVar19 = (int *)FUN_00479100();
                  *piVar19 = iVar15 - iVar13 >> 2;
                  uStack_58 = 0xf;
                  uStack_5c = 0;
                  pvStack_6c = (void *)((uint)pvStack_6c & 0xffffff00);
                  FUN_004029a0("Effects/Teleport01",0x12);
                  puStack_10 = (undefined1 *)0x3;
                  uVar12 = FUN_0049be60();
                  puStack_10 = (undefined1 *)0xffffffff;
                  if (0xf < uStack_58) {
                    operator_delete(pvStack_6c);
                  }
                  this_01 = (CCObject *)FUN_0049a710(uVar12,CONCAT12(DAT_00519e72,DAT_00519e70));
                  cocos2d::CCObject::retain(this_01);
                  (**(code **)(*DAT_0059edbc + 0xec))(this_01,300);
                  puVar5 = (undefined1 *)piVar16[0x1b];
                  if (&stack0xffffff20 < puVar5) {
                    puVar6 = (undefined1 *)*puVar1;
                    if (&stack0xffffff20 < puVar6) goto LAB_00476739;
                    if (puVar5 == (undefined1 *)piVar16[0x1c]) {
                      FUN_00479400();
                    }
                    pCVar23 = local_d4[1];
                    if ((undefined4 *)piVar16[0x1b] != (undefined4 *)0x0) {
                      *(undefined4 *)piVar16[0x1b] =
                           *(undefined4 *)(*puVar1 + ((int)&stack0xffffff20 - (int)puVar6 >> 2) * 4)
                      ;
                    }
                  }
                  else {
LAB_00476739:
                    if (puVar5 == (undefined1 *)piVar16[0x1c]) {
                      FUN_00479400();
                    }
                    if ((undefined4 *)piVar16[0x1b] != (undefined4 *)0x0) {
                      *(undefined4 *)piVar16[0x1b] = this_01;
                    }
                  }
                  piVar16[0x1b] = piVar16[0x1b] + 4;
                  (**(code **)(*(int *)this_01 + 0x38))(&pCStack_bc,pCVar23,1);
                  pCStack_c4 = (CCTexture2D *)((float)pCStack_c4 - (float)_DAT_0052c608);
                  (**(code **)(*(int *)this_01 + 0x48))(&local_c8);
                  FUN_004773d0(0,0);
                  iVar15 = DAT_005a0904;
                }
              }
            }
          }
LAB_0047679a:
          pvVar24 = pvStack_b8;
          local_d4[1] = local_d4[1] + 1;
          iVar13 = FUN_0048b2e0();
        } while ((int)local_d4[1] < iVar13);
      }
    }
    pCVar11 = local_c8;
    if (DAT_005a09e4 != '\0') {
      local_d4[1] = (CCTexture2D *)0x0;
      pCVar25 = local_c8 + 0x58;
      do {
        this_02 = cocos2d::CCSprite::spriteWithFile("RangedAttackArrow.png");
        local_d4[0] = (CCTexture2D *)this_02;
        cocos2d::CCObject::retain((CCObject *)this_02);
        (**(code **)(*(int *)(this_02 + 0x108) + 0xc))(0);
        iVar15 = *(int *)this_02;
        uVar12 = cocos2d::CCPoint::CCPoint((CCPoint *)&local_b4,0.0,_DAT_0051f190);
        (**(code **)(iVar15 + 0x80))(uVar12);
        (**(code **)(*(int *)this_02 + 0x30))(_DAT_00519edc);
        (**(code **)(*DAT_0059edbc + 0xec))(this_02,200);
        ppCVar7 = *(CCTexture2D ***)(pCVar11 + 0x5c);
        if ((local_d4 < ppCVar7) && (ppCVar8 = *(CCTexture2D ***)pCVar25, ppCVar8 <= local_d4)) {
          if (ppCVar7 == *(CCTexture2D ***)(pCVar11 + 0x60)) {
            uVar14 = (int)ppCVar7 - (int)ppCVar8 >> 2;
            if (0x3ffffffe < uVar14) {
LAB_004769e9:
                    /* WARNING: Subroutine does not return */
              std::_Xlength_error("vector<T> too long");
            }
            uVar14 = uVar14 + 1;
            uVar20 = (int)*(CCTexture2D ***)(pCVar11 + 0x60) - (int)ppCVar8 >> 2;
            if (uVar20 < uVar14) {
              if (0x3fffffff - (uVar20 >> 1) < uVar20) {
                uVar20 = 0;
              }
              else {
                uVar20 = uVar20 + (uVar20 >> 1);
              }
              if (uVar20 < uVar14) {
                uVar20 = uVar14;
              }
              FUN_00403590(uVar20);
            }
          }
          if (*(undefined4 **)(pCVar11 + 0x5c) != (undefined4 *)0x0) {
            **(undefined4 **)(pCVar11 + 0x5c) =
                 *(undefined4 *)(*(uint *)pCVar25 + ((int)local_d4 - (int)ppCVar8 >> 2) * 4);
          }
        }
        else {
          if (ppCVar7 == *(CCTexture2D ***)(pCVar11 + 0x60)) {
            uVar14 = (int)((int)ppCVar7 - *(uint *)pCVar25) >> 2;
            if (0x3ffffffe < uVar14) goto LAB_004769e9;
            uVar14 = uVar14 + 1;
            uVar20 = (int)((int)*(CCTexture2D ***)(pCVar11 + 0x60) - *(uint *)pCVar25) >> 2;
            if (uVar20 < uVar14) {
              if (0x3fffffff - (uVar20 >> 1) < uVar20) {
                uVar20 = 0;
              }
              else {
                uVar20 = uVar20 + (uVar20 >> 1);
              }
              if (uVar20 < uVar14) {
                uVar20 = uVar14;
              }
              FUN_00403590(uVar20);
            }
          }
          if (*(undefined4 **)(pCVar11 + 0x5c) != (undefined4 *)0x0) {
            **(undefined4 **)(pCVar11 + 0x5c) = this_02;
          }
        }
        *(int *)(pCVar11 + 0x5c) = *(int *)(pCVar11 + 0x5c) + 4;
        local_d4[1] = local_d4[1] + 1;
      } while ((int)local_d4[1] < 4);
    }
    if (*(int *)(local_b4 + 0x24) != 0) {
      FUN_00475030();
      uStack_c = 4;
      pvVar24 = (void *)0x0;
      pvStack_b8 = (void *)(iStack_ac - (int)pvStack_b0 >> 2);
      if (pvStack_b8 != (void *)0x0) {
        do {
          pCVar11 = operator_new(0x220);
          uStack_c._0_1_ = 5;
          pCStack_bc = pCVar11;
          if (pCVar11 == (CCSprite *)0x0) {
            pCVar11 = (CCSprite *)0x0;
          }
          else {
            cocos2d::CCSprite::CCSprite(pCVar11);
            *(undefined ***)(pCVar11 + 0x1d4) = &PTR_FUN_00525de4;
            *(undefined4 *)(pCVar11 + 0x1d8) = 0xffffffff;
            *(undefined4 *)(pCVar11 + 0x1dc) = 0xffffffff;
            *(undefined4 *)(pCVar11 + 0x1e0) = 0;
            uStack_c._0_1_ = 7;
            *(undefined ***)pCVar11 = &PTR_copyWithZone_0052103c;
            *(undefined ***)(pCVar11 + 0x104) = &PTR_LAB_00521164;
            *(undefined ***)(pCVar11 + 0x108) = &PTR_LAB_00521178;
            *(undefined ***)(pCVar11 + 0x1d4) = &PTR_LAB_00521194;
            cocos2d::CCPoint::CCPoint((CCPoint *)(pCVar11 + 0x214));
            *(undefined4 *)(pCVar11 + 0x21c) = 0xffffffff;
          }
          uStack_c = CONCAT31(uStack_c._1_3_,4);
          cocos2d::CCSprite::initWithFile(pCVar11,"DeployZone01.png");
          cocos2d::CCObject::autorelease((CCObject *)pCVar11);
          (**(code **)(*(int *)pCVar11 + 0xa8))(0);
          (**(code **)(*DAT_0059edbc + 0xec))(pCVar11,8);
          FUN_00451ae0(*(undefined4 *)(*(int *)(pCStack_bc + (int)pvVar24 * 4) + 4));
          *(uint *)(pCVar11 + 0x1e4) = uStack_58;
          *(undefined4 *)(pCVar11 + 0x1e8) = uStack_54;
          *(undefined4 *)(pCVar11 + 0x1ec) = uStack_50;
          *(undefined4 *)(pCVar11 + 0x1f0) = uStack_4c;
          *(undefined4 *)(pCVar11 + 500) = uStack_48;
          *(undefined4 *)(pCVar11 + 0x1f8) = uStack_44;
          *(undefined4 *)(pCVar11 + 0x1fc) = uStack_40;
          *(undefined4 *)(pCVar11 + 0x200) = uStack_3c;
          *(undefined4 *)(pCVar11 + 0x204) = uStack_38;
          *(undefined4 *)(pCVar11 + 0x208) = uStack_34;
          *(undefined4 *)(pCVar11 + 0x20c) = uStack_30;
          *(undefined4 *)(pCVar11 + 0x210) = uStack_2c;
          pCVar11 = operator_new(0x220);
          uStack_18 = 8;
          local_c8 = pCVar11;
          if (pCVar11 == (CCSprite *)0x0) {
            pCVar11 = (CCSprite *)0x0;
          }
          else {
            cocos2d::CCSprite::CCSprite(pCVar11);
            *(undefined ***)(pCVar11 + 0x1d4) = &PTR_FUN_00525de4;
            *(undefined4 *)(pCVar11 + 0x1d8) = 0xffffffff;
            *(undefined4 *)(pCVar11 + 0x1dc) = 0xffffffff;
            *(undefined4 *)(pCVar11 + 0x1e0) = 0;
            uStack_18 = 10;
            *(undefined ***)pCVar11 = &PTR_copyWithZone_0052103c;
            *(undefined ***)(pCVar11 + 0x104) = &PTR_LAB_00521164;
            *(undefined ***)(pCVar11 + 0x108) = &PTR_LAB_00521178;
            *(undefined ***)(pCVar11 + 0x1d4) = &PTR_LAB_00521194;
            cocos2d::CCPoint::CCPoint((CCPoint *)(pCVar11 + 0x214));
            *(undefined4 *)(pCVar11 + 0x21c) = 0xffffffff;
          }
          uStack_18 = 4;
          cocos2d::CCSprite::initWithFile(pCVar11,"DeployZone01.png");
          cocos2d::CCObject::autorelease((CCObject *)pCVar11);
          (**(code **)(*(int *)pCVar11 + 0x3c))(1);
          (**(code **)(*(int *)pCVar11 + 0xa8))(0);
          (**(code **)(*DAT_0059edbc + 0xec))(pCVar11,8);
          FUN_00451ae0(*(undefined4 *)(*(int *)((int)pvStack_b0 + (int)pvVar24 * 4) + 4));
          *(undefined4 *)(pCVar11 + 0x1e4) = uStack_4c;
          *(undefined4 *)(pCVar11 + 0x1e8) = uStack_48;
          *(undefined4 *)(pCVar11 + 0x1ec) = uStack_44;
          *(undefined4 *)(pCVar11 + 0x1f0) = uStack_40;
          *(undefined4 *)(pCVar11 + 500) = uStack_3c;
          *(undefined4 *)(pCVar11 + 0x1f8) = uStack_38;
          *(undefined4 *)(pCVar11 + 0x1fc) = uStack_34;
          *(undefined4 *)(pCVar11 + 0x200) = uStack_30;
          *(undefined4 *)(pCVar11 + 0x204) = uStack_2c;
          *(undefined4 *)(pCVar11 + 0x208) = uStack_28;
          pvVar24 = (void *)((int)pvVar24 + 1);
          *(undefined4 *)(pCVar11 + 0x20c) = uStack_24;
          *(undefined4 *)(pCVar11 + 0x210) = uStack_20;
        } while (pvVar24 < pvStack_b8);
      }
      if (pvStack_b0 != (void *)0x0) {
        operator_delete(pvStack_b0);
      }
    }
  }
  *unaff_FS_OFFSET = local_14;
  __security_check_cookie(local_1c ^ (uint)local_d4);
  return;
LAB_00476280:
  uVar14 = uVar14 + 1;
  if (uVar20 <= uVar14) goto LAB_0047679a;
  goto LAB_00476272;
}



// ==== 00479810  FUN_00479810  size=607 ====

void FUN_00479810(void)

{
  void *pvVar1;
  CCLayer *unaff_ESI;
  
  cocos2d::CCLayer::CCLayer(unaff_ESI);
  *(undefined ***)unaff_ESI = &PTR_copyWithZone_00521ebc;
  *(undefined ***)(unaff_ESI + 0x104) = &PTR_LAB_00521ff8;
  *(undefined ***)(unaff_ESI + 0x108) = &PTR_LAB_00522028;
  *(undefined ***)(unaff_ESI + 0x10c) = &PTR_LAB_00522030;
  *(undefined4 *)(unaff_ESI + 0x118) = 0;
  *(undefined4 *)(unaff_ESI + 0x11c) = 0;
  *(undefined4 *)(unaff_ESI + 0x120) = 0;
  *(undefined4 *)(unaff_ESI + 0x124) = 0;
  *(undefined4 *)(unaff_ESI + 0x128) = 0;
  *(undefined4 *)(unaff_ESI + 300) = 0;
  *(undefined4 *)(unaff_ESI + 0x130) = 0;
  *(undefined4 *)(unaff_ESI + 0x134) = 0;
  *(undefined4 *)(unaff_ESI + 0x138) = 0;
  *(undefined4 *)(unaff_ESI + 0x13c) = 0;
  *(undefined4 *)(unaff_ESI + 0x140) = 0;
  *(undefined4 *)(unaff_ESI + 0x144) = 0;
  *(undefined4 *)(unaff_ESI + 0x148) = 0;
  *(undefined4 *)(unaff_ESI + 0x14c) = 0;
  *(undefined4 *)(unaff_ESI + 0x150) = 0;
  *(undefined4 *)(unaff_ESI + 0x154) = 0;
  *(undefined4 *)(unaff_ESI + 0x158) = 0;
  *(undefined4 *)(unaff_ESI + 0x15c) = 0;
  *(undefined4 *)(unaff_ESI + 0x160) = 0;
  *(undefined4 *)(unaff_ESI + 0x18c) = 0;
  *(undefined4 *)(unaff_ESI + 0x1b8) = 0;
  *(undefined4 *)(unaff_ESI + 0x1e4) = 0;
  *(undefined4 *)(unaff_ESI + 0x1e8) = 0;
  *(undefined4 *)(unaff_ESI + 0x1ec) = 0;
  *(undefined4 *)(unaff_ESI + 0x1f0) = 0;
  *(undefined4 *)(unaff_ESI + 0x1f8) = 0;
  *(undefined4 *)(unaff_ESI + 0x1fc) = 0;
  *(undefined4 *)(unaff_ESI + 0x200) = 0;
  *(undefined4 *)(unaff_ESI + 0x204) = 0;
  *(undefined4 *)(unaff_ESI + 0x208) = 0;
  *(undefined4 *)(unaff_ESI + 0x20c) = 0;
  *(undefined4 *)(unaff_ESI + 0x210) = 0;
  *(undefined4 *)(unaff_ESI + 0x214) = 0;
  *(undefined4 *)(unaff_ESI + 0x218) = 0;
  *(undefined4 *)(unaff_ESI + 0x21c) = 0;
  *(undefined4 *)(unaff_ESI + 0x220) = 0;
  *(undefined4 *)(unaff_ESI + 0x224) = 0;
  *(undefined4 *)(unaff_ESI + 0x22c) = 0;
  *(undefined4 *)(unaff_ESI + 0x230) = 0;
  *(undefined4 *)(unaff_ESI + 0x234) = 0;
  *(undefined4 *)(unaff_ESI + 0x238) = 0;
  *(undefined4 *)(unaff_ESI + 0x23c) = 0;
  *(undefined4 *)(unaff_ESI + 0x240) = 0;
  *(undefined4 *)(unaff_ESI + 0x244) = 0;
  *(undefined4 *)(unaff_ESI + 0x248) = 0;
  *(undefined4 *)(unaff_ESI + 0x24c) = 0;
  *(undefined4 *)(unaff_ESI + 0x250) = 0;
  *(undefined4 *)(unaff_ESI + 0x254) = 0;
  *(undefined4 *)(unaff_ESI + 600) = 0;
  *(undefined4 *)(unaff_ESI + 0x25c) = 0;
  *(undefined4 *)(unaff_ESI + 0x274) = 0x3f800000;
  *(undefined2 *)(unaff_ESI + 0x270) = 0;
  *(undefined4 *)(unaff_ESI + 0x278) = 0;
  unaff_ESI[0x27c] = (CCLayer)0x0;
  *(undefined4 *)(unaff_ESI + 0x280) = 0;
  *(undefined4 *)(unaff_ESI + 0x268) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x26c) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x288) = 0;
  *(undefined4 *)(unaff_ESI + 0x28c) = 0;
  *(undefined4 *)(unaff_ESI + 0x290) = 0;
  unaff_ESI[0x2a0] = (CCLayer)0x0;
  *(undefined4 *)(unaff_ESI + 0x2b4) = 0;
  *(undefined4 *)(unaff_ESI + 0x2b8) = 0;
  *(undefined4 *)(unaff_ESI + 700) = 0;
  *(undefined4 *)(unaff_ESI + 0x2c4) = 0;
  *(undefined4 *)(unaff_ESI + 0x2c8) = 0;
  *(undefined2 *)(unaff_ESI + 0x2cc) = 0x101;
  unaff_ESI[0x2ce] = (CCLayer)0x1;
  pvVar1 = *(void **)(unaff_ESI + 0x1e8);
  if (pvVar1 != *(void **)(unaff_ESI + 0x1ec)) {
    memmove(pvVar1,*(void **)(unaff_ESI + 0x1ec),0);
    *(void **)(unaff_ESI + 0x1ec) = pvVar1;
  }
  pvVar1 = *(void **)(unaff_ESI + 0x2b4);
  if (pvVar1 != *(void **)(unaff_ESI + 0x2b8)) {
    memmove(pvVar1,*(void **)(unaff_ESI + 0x2b8),0);
    *(void **)(unaff_ESI + 0x2b8) = pvVar1;
  }
  *(undefined2 *)(unaff_ESI + 0x2d8) = 0;
  *(undefined4 *)(unaff_ESI + 0x2dc) = 0;
  *(undefined4 *)(unaff_ESI + 0x2e0) = 0;
  return;
}



// ==== 00479aa0  FUN_00479aa0  size=1833 ====

void FUN_00479aa0(CCLayer *param_1)

{
  CCObject *pCVar1;
  CCNode *this;
  void *pvVar2;
  uint uVar3;
  int iVar4;
  CCLayer *pCVar5;
  int *unaff_FS_OFFSET;
  int local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  puStack_c = &LAB_004f5541;
  local_10 = *unaff_FS_OFFSET;
  uVar3 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  *(undefined ***)param_1 = &PTR_copyWithZone_00521ebc;
  *(undefined ***)(param_1 + 0x104) = &PTR_LAB_00521ff8;
  *(undefined ***)(param_1 + 0x108) = &PTR_LAB_00522028;
  *(undefined ***)(param_1 + 0x10c) = &PTR_LAB_00522030;
  local_8 = 4;
  pCVar1 = *(CCObject **)(param_1 + 0x118);
  if (pCVar1 != (CCObject *)0x0) {
    *(undefined4 *)(param_1 + 0x118) = 0;
    (**(code **)(*(int *)pCVar1 + 0x18))(1,uVar3);
    cocos2d::CCObject::release(pCVar1);
  }
  FUN_004846d0();
  if (*(CCNode **)(param_1 + 0x11c) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x11c),true);
  }
  if (*(CCNode **)(param_1 + 0x120) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x120),true);
  }
  if (*(CCNode **)(param_1 + 0x124) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x124),true);
  }
  if (*(CCNode **)(param_1 + 0x128) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x128),true);
  }
  if (*(CCNode **)(param_1 + 300) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 300),true);
  }
  if (*(CCNode **)(param_1 + 0x130) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x130),true);
  }
  if (*(CCNode **)(param_1 + 0x134) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x134),true);
  }
  if (*(CCNode **)(param_1 + 0x140) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x140),true);
  }
  if (*(CCNode **)(param_1 + 0x144) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x144),true);
  }
  if (*(CCNode **)(param_1 + 0x148) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x148),true);
  }
  if (*(CCNode **)(param_1 + 0x14c) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x14c),true);
  }
  if (*(CCNode **)(param_1 + 0x150) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x150),true);
  }
  if (*(CCNode **)(param_1 + 0x154) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x154),true);
  }
  if (*(CCNode **)(param_1 + 0x158) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x158),true);
  }
  if (*(CCNode **)(param_1 + 0x15c) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x15c),true);
  }
  if (*(CCNode **)(param_1 + 0x160) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x160),true);
  }
  if (*(CCNode **)(param_1 + 0x1f8) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x1f8),true);
  }
  if (*(CCNode **)(param_1 + 0x1fc) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x1fc),true);
  }
  if (*(CCNode **)(param_1 + 0x214) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x214),true);
  }
  if (*(CCNode **)(param_1 + 0x224) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x224),true);
  }
  if (*(CCNode **)(param_1 + 0x230) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x230),true);
  }
  if (*(CCNode **)(param_1 + 0x234) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x234),true);
  }
  if (*(CCNode **)(param_1 + 0x218) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x218),true);
  }
  if (*(CCNode **)(param_1 + 0x21c) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x21c),true);
  }
  if (*(CCNode **)(param_1 + 0x220) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x220),true);
  }
  if (*(CCNode **)(param_1 + 0x2c4) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x2c4),true);
  }
  pCVar5 = param_1 + 400;
  local_14 = 10;
  do {
    if (*(CCNode **)(pCVar5 + -0x2c) != (CCNode *)0x0) {
      cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(pCVar5 + -0x2c),true);
    }
    if (*(CCObject **)(pCVar5 + -0x2c) != (CCObject *)0x0) {
      cocos2d::CCObject::release(*(CCObject **)(pCVar5 + -0x2c));
    }
    if (*(CCNode **)pCVar5 != (CCNode *)0x0) {
      cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)pCVar5,true);
      if (*(CCObject **)pCVar5 != (CCObject *)0x0) {
        cocos2d::CCObject::release(*(CCObject **)pCVar5);
      }
    }
    pCVar5 = pCVar5 + 4;
    local_14 = local_14 + -1;
  } while (local_14 != 0);
  pCVar5 = param_1 + 0x1bc;
  iVar4 = 10;
  do {
    if (*(int *)pCVar5 != 0) {
      this = *(CCNode **)(*(int *)pCVar5 + 8);
      if (this != (CCNode *)0x0) {
        cocos2d::CCNode::removeFromParentAndCleanup(this,true);
      }
      if (*(CCObject **)(*(int *)pCVar5 + 8) != (CCObject *)0x0) {
        cocos2d::CCObject::release(*(CCObject **)(*(int *)pCVar5 + 8));
      }
      if (*(undefined4 **)pCVar5 != (undefined4 *)0x0) {
        (**(code **)**(undefined4 **)pCVar5)(1);
      }
    }
    pCVar5 = pCVar5 + 4;
    iVar4 = iVar4 + -1;
  } while (iVar4 != 0);
  uVar3 = 0;
  if (*(int *)(param_1 + 0x1ec) - *(int *)(param_1 + 0x1e8) >> 2 != 0) {
    do {
      if (*(int *)(*(int *)(param_1 + 0x1e8) + uVar3 * 4) != 0) {
        cocos2d::CCNode::removeFromParentAndCleanup
                  (*(CCNode **)(*(int *)(param_1 + 0x1e8) + uVar3 * 4),true);
        if (*(int *)(*(int *)(param_1 + 0x1e8) + uVar3 * 4) != 0) {
          cocos2d::CCObject::release(*(CCObject **)(*(int *)(param_1 + 0x1e8) + uVar3 * 4));
        }
      }
      uVar3 = uVar3 + 1;
    } while (uVar3 < (uint)(*(int *)(param_1 + 0x1ec) - *(int *)(param_1 + 0x1e8) >> 2));
  }
  pvVar2 = *(void **)(param_1 + 0x1e8);
  if (pvVar2 != *(void **)(param_1 + 0x1ec)) {
    memmove(pvVar2,*(void **)(param_1 + 0x1ec),0);
    *(void **)(param_1 + 0x1ec) = pvVar2;
  }
  if (*(CCObject **)(param_1 + 0x11c) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x11c));
  }
  if (*(CCObject **)(param_1 + 0x120) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x120));
  }
  if (*(CCObject **)(param_1 + 0x124) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x124));
  }
  if (*(CCObject **)(param_1 + 0x128) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x128));
  }
  if (*(CCObject **)(param_1 + 300) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 300));
  }
  if (*(CCObject **)(param_1 + 0x130) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x130));
  }
  if (*(CCObject **)(param_1 + 0x134) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x134));
  }
  if (*(CCObject **)(param_1 + 0x140) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x140));
  }
  if (*(CCObject **)(param_1 + 0x144) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x144));
  }
  if (*(CCObject **)(param_1 + 0x148) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x148));
  }
  if (*(CCObject **)(param_1 + 0x14c) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x14c));
  }
  if (*(CCObject **)(param_1 + 0x150) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x150));
  }
  if (*(CCObject **)(param_1 + 0x154) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x154));
  }
  if (*(CCObject **)(param_1 + 0x158) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x158));
  }
  if (*(CCObject **)(param_1 + 0x15c) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x15c));
  }
  if (*(CCObject **)(param_1 + 0x160) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x160));
  }
  if (*(CCObject **)(param_1 + 0x1f8) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x1f8));
  }
  if (*(CCObject **)(param_1 + 0x1fc) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x1fc));
  }
  if (*(CCObject **)(param_1 + 0x214) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x214));
  }
  if (*(CCObject **)(param_1 + 0x224) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x224));
  }
  if (*(CCObject **)(param_1 + 0x230) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x230));
  }
  if (*(CCObject **)(param_1 + 0x234) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x234));
  }
  if (*(CCObject **)(param_1 + 0x218) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x218));
  }
  if (*(CCObject **)(param_1 + 0x23c) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x23c));
  }
  if (*(CCObject **)(param_1 + 0x238) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x238));
  }
  if (*(CCObject **)(param_1 + 0x21c) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x21c));
  }
  if (*(CCObject **)(param_1 + 0x220) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x220));
  }
  if (*(CCObject **)(param_1 + 0x2dc) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x2dc));
  }
  *(undefined4 *)(param_1 + 0x2e0) = 0;
  if (*(CCObject **)(param_1 + 0x200) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x200));
  }
  if (*(CCObject **)(param_1 + 0x204) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x204));
  }
  if (*(CCObject **)(param_1 + 0x208) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x208));
  }
  if (*(CCObject **)(param_1 + 0x20c) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x20c));
  }
  if (*(CCObject **)(param_1 + 0x210) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x210));
  }
  if (*(CCObject **)(param_1 + 0x228) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x228));
  }
  if (*(CCObject **)(param_1 + 0x240) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x240));
  }
  if (*(CCObject **)(param_1 + 0x244) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x244));
  }
  if (*(CCObject **)(param_1 + 0x24c) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x24c));
  }
  if (*(CCObject **)(param_1 + 0x250) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x250));
  }
  if (*(CCObject **)(param_1 + 0x248) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x248));
  }
  if (*(CCObject **)(param_1 + 0x2c4) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x2c4));
  }
  uVar3 = 0;
  if (*(int *)(param_1 + 600) - *(int *)(param_1 + 0x254) >> 3 != 0) {
    do {
      pCVar1 = *(CCObject **)(*(int *)(param_1 + 0x254) + uVar3 * 8);
      if (pCVar1 != (CCObject *)0x0) {
        cocos2d::CCObject::release(pCVar1);
      }
      pCVar1 = *(CCObject **)(*(int *)(param_1 + 0x254) + 4 + uVar3 * 8);
      if (pCVar1 != (CCObject *)0x0) {
        cocos2d::CCObject::release(pCVar1);
      }
      uVar3 = uVar3 + 1;
    } while (uVar3 < (uint)(*(int *)(param_1 + 600) - *(int *)(param_1 + 0x254) >> 3));
  }
  if (*(CCNode **)(param_1 + 0x138) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x138),true);
    if (*(CCObject **)(param_1 + 0x138) != (CCObject *)0x0) {
      cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x138));
      *(undefined4 *)(param_1 + 0x138) = 0;
    }
  }
  if (*(CCNode **)(param_1 + 0x13c) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x13c),true);
    if (*(CCObject **)(param_1 + 0x13c) != (CCObject *)0x0) {
      cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x13c));
      *(undefined4 *)(param_1 + 0x13c) = 0;
    }
  }
  if ((CCLayer *)DAT_0059edbc == param_1) {
    DAT_0059edbc = (undefined4 *)0x0;
  }
  if (*(CCNode **)(param_1 + 0x280) != (CCNode *)0x0) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x280),true);
    *(undefined4 *)(param_1 + 0x280) = 0;
  }
  FUN_004850c0();
  pvVar2 = *(void **)(param_1 + 0x2c8);
  if (pvVar2 != (void *)0x0) {
    FUN_0049f4b0(pvVar2);
    operator_delete(pvVar2);
  }
  *(undefined4 *)(param_1 + 0x2c8) = 0;
  if (*(void **)(param_1 + 0x2b4) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0x2b4));
  }
  *(undefined4 *)(param_1 + 0x2b4) = 0;
  *(undefined4 *)(param_1 + 0x2b8) = 0;
  *(undefined4 *)(param_1 + 700) = 0;
  if (*(void **)(param_1 + 0x288) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0x288));
  }
  *(undefined4 *)(param_1 + 0x288) = 0;
  *(undefined4 *)(param_1 + 0x28c) = 0;
  *(undefined4 *)(param_1 + 0x290) = 0;
  if (*(void **)(param_1 + 0x254) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0x254));
  }
  *(undefined4 *)(param_1 + 0x254) = 0;
  *(undefined4 *)(param_1 + 600) = 0;
  *(undefined4 *)(param_1 + 0x25c) = 0;
  if (*(void **)(param_1 + 0x1e8) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0x1e8));
  }
  *(undefined4 *)(param_1 + 0x1e8) = 0;
  *(undefined4 *)(param_1 + 0x1ec) = 0;
  *(undefined4 *)(param_1 + 0x1f0) = 0;
  local_8 = 0xffffffff;
  cocos2d::CCLayer::~CCLayer(param_1);
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 0047a1d0  FUN_0047a1d0  size=8643 ====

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



// ==== 0048e7f0  FUN_0048e7f0  size=1236 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 * FUN_0048e7f0(undefined4 *param_1)

{
  void *_Dst;
  float fVar1;
  undefined4 *puVar2;
  undefined4 uVar3;
  int *unaff_FS_OFFSET;
  CCPoint local_1c [12];
  int local_10;
  undefined1 *puStack_c;
  undefined1 local_8;
  undefined3 uStack_7;
  
  puStack_c = &LAB_004fe085;
  local_10 = *unaff_FS_OFFSET;
  *unaff_FS_OFFSET = (int)&local_10;
  *param_1 = &PTR_FUN_00523cac;
  param_1[8] = 0xf;
  param_1[7] = 0;
  *(undefined1 *)(param_1 + 3) = 0;
  param_1[0xf] = 0xf;
  param_1[0xe] = 0;
  *(undefined1 *)(param_1 + 10) = 0;
  param_1[0x16] = 0xf;
  param_1[0x15] = 0;
  *(undefined1 *)(param_1 + 0x11) = 0;
  param_1[0x1d] = 0xf;
  param_1[0x1c] = 0;
  *(undefined1 *)(param_1 + 0x18) = 0;
  param_1[0x24] = 0xf;
  param_1[0x23] = 0;
  *(undefined1 *)(param_1 + 0x1f) = 0;
  param_1[0x2b] = 0xf;
  param_1[0x2a] = 0;
  *(undefined1 *)(param_1 + 0x26) = 0;
  param_1[0x32] = 0xf;
  param_1[0x31] = 0;
  *(undefined1 *)(param_1 + 0x2d) = 0;
  param_1[0x39] = 0xf;
  param_1[0x38] = 0;
  *(undefined1 *)(param_1 + 0x34) = 0;
  param_1[0x40] = 0xf;
  param_1[0x3f] = 0;
  *(undefined1 *)(param_1 + 0x3b) = 0;
  param_1[0x47] = 0xf;
  param_1[0x46] = 0;
  *(undefined1 *)(param_1 + 0x42) = 0;
  param_1[0x70] = 0xf;
  param_1[0x6f] = 0;
  *(undefined1 *)(param_1 + 0x6b) = 0;
  param_1[0x77] = 0xf;
  param_1[0x76] = 0;
  *(undefined1 *)(param_1 + 0x72) = 0;
  local_8 = 0xb;
  uStack_7 = 0;
  cocos2d::CCPoint::CCPoint((CCPoint *)(param_1 + 0x7d));
  param_1[0x8b] = 0xf;
  param_1[0x8a] = 0;
  *(undefined1 *)(param_1 + 0x86) = 0;
  param_1[0x92] = 0xf;
  param_1[0x91] = 0;
  *(undefined1 *)(param_1 + 0x8d) = 0;
  param_1[0x99] = 0xf;
  param_1[0x98] = 0;
  *(undefined1 *)(param_1 + 0x94) = 0;
  param_1[0xa0] = 0xf;
  param_1[0x9f] = 0;
  *(undefined1 *)(param_1 + 0x9b) = 0;
  param_1[0xa6] = 0;
  param_1[0xa7] = 0;
  param_1[0xa8] = 0;
  param_1[0xaa] = 0;
  param_1[0xab] = 0;
  param_1[0xac] = 0;
  param_1[0xae] = 0;
  param_1[0xaf] = 0;
  param_1[0xb0] = 0;
  param_1[0xb7] = 0xf;
  param_1[0xb6] = 0;
  *(undefined1 *)(param_1 + 0xb2) = 0;
  param_1[0xbe] = 0xf;
  param_1[0xbd] = 0;
  *(undefined1 *)(param_1 + 0xb9) = 0;
  param_1[0xc5] = 0xf;
  param_1[0xc4] = 0;
  *(undefined1 *)(param_1 + 0xc0) = 0;
  _local_8 = CONCAT31(uStack_7,0x15);
  param_1[1] = 0xffffffff;
  param_1[2] = 0xffffffff;
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  *(byte *)((int)param_1 + 0x19a) = *(byte *)((int)param_1 + 0x19a) & 0xf8;
  param_1[0x55] = 0;
  *(byte *)((int)param_1 + 0x19e) = *(byte *)((int)param_1 + 0x19e) & 0xf0;
  param_1[0x56] = 0x3f800000;
  param_1[0x49] = 0;
  param_1[0x57] = 0x3f800000;
  param_1[0x4a] = 0xffffffff;
  param_1[0x4b] = 0xffffffff;
  param_1[0x59] = 0;
  param_1[0x4c] = 0xffffffff;
  param_1[0x5a] = 0;
  *(undefined2 *)(param_1 + 0x66) = 0x3d0;
  param_1[0x5c] = 0x3f800000;
  *(undefined2 *)((int)param_1 + 0x19b) = 0x8001;
  *(undefined1 *)((int)param_1 + 0x19d) = 0;
  param_1[0x7c] = 0xffffffff;
  param_1[0x4d] = 0;
  param_1[0x4e] = 0;
  param_1[0x4f] = 0;
  param_1[0x50] = 0;
  param_1[0x51] = 0;
  param_1[0x52] = 0;
  param_1[0x53] = 0;
  param_1[0x54] = 0;
  param_1[0x58] = 0xffffffff;
  param_1[0x5b] = 0xffffffff;
  param_1[0x5d] = _DAT_00519ebc;
  param_1[0x5e] = 0;
  param_1[0x5f] = 0;
  uVar3 = _DAT_0052c22c;
  param_1[0x60] = 1;
  param_1[0x65] = uVar3;
  param_1[0x61] = 0;
  param_1[0x62] = 0;
  param_1[99] = 0;
  param_1[100] = 0;
  *(undefined2 *)((int)param_1 + 0x19f) = 0;
  param_1[0x69] = 0;
  param_1[0x6a] = 0x10101;
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  param_1[0x79] = 0x3f800000;
  fVar1 = _DAT_0051f190;
  param_1[0x7a] = 0xffffffff;
  *(undefined2 *)(param_1 + 0x7b) = 0;
  puVar2 = (undefined4 *)cocos2d::CCPoint::CCPoint(local_1c,fVar1,fVar1);
  param_1[0x7d] = *puVar2;
  param_1[0x7e] = puVar2[1];
  param_1[0x7f] = 0;
  param_1[0x80] = 0;
  param_1[0x81] = 0;
  param_1[0x82] = 0;
  param_1[0x83] = 0;
  param_1[0x84] = 0;
  param_1[0x85] = 0;
  FUN_004029a0("<short help goes here>",0x16);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  param_1[0xa2] = 0xffffffff;
  param_1[0xa3] = 0xffffffff;
  param_1[0xa4] = 0xffffffff;
  param_1[0xa5] = 0;
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  FUN_004029a0(&DAT_0051b42c,0);
  if (param_1[0xaa] != param_1[0xab]) {
    uVar3 = FUN_00420980(param_1[0xab],param_1);
    FUN_0041f2a0();
    param_1[0xab] = uVar3;
  }
  _Dst = (void *)param_1[0xae];
  if (_Dst != (void *)param_1[0xaf]) {
    memmove(_Dst,(void *)param_1[0xaf],0);
    param_1[0xaf] = _Dst;
  }
  *unaff_FS_OFFSET = local_10;
  return param_1;
}



