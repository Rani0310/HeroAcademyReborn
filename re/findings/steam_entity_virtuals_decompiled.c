// ================= 004516a0 FUN_004516a0 =================

void FUN_004516a0(void)

{
  FUN_00443210();
  return;
}



// ================= 00443470 FUN_00443470 =================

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



// ================= 004e1460 FUN_004e1460 =================

undefined4 __fastcall FUN_004e1460(int param_1)

{
  return *(undefined4 *)(param_1 + 4);
}



// ================= 0043d420 FUN_0043d420 =================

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



// ================= 0043d3e0 FUN_0043d3e0 =================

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



// ================= 0043d480 FUN_0043d480 =================

void __fastcall FUN_0043d480(int param_1)

{
  if (*(undefined4 **)(param_1 + 4) != (undefined4 *)0x0) {
    (**(code **)**(undefined4 **)(param_1 + 4))(1);
  }
  *(undefined4 *)(param_1 + 4) = 0;
  return;
}



// ================= 0043d4a0 FUN_0043d4a0 =================

bool __fastcall FUN_0043d4a0(int param_1)

{
  return *(int *)(param_1 + 4) != 0;
}



// ================= 0043d4b0 FUN_0043d4b0 =================

CCPoint * __thiscall FUN_0043d4b0(int param_1,CCPoint *param_2)

{
  if (*(int *)(param_1 + 4) != 0) {
    (**(code **)(**(int **)(param_1 + 4) + 0xc))(param_2);
    return param_2;
  }
  cocos2d::CCPoint::CCPoint(param_2,0.0,0.0);
  return param_2;
}



// ================= 0043d4f0 FUN_0043d4f0 =================

CCSize * __thiscall FUN_0043d4f0(int param_1,CCSize *param_2)

{
  if (*(int *)(param_1 + 4) != 0) {
    (**(code **)(**(int **)(param_1 + 4) + 0x10))(param_2);
    return param_2;
  }
  cocos2d::CCSize::CCSize(param_2,0.0,0.0);
  return param_2;
}



// ================= 004434f0 FUN_004434f0 =================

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



// ================= 00443540 FUN_00443540 =================

void __fastcall FUN_00443540(int *param_1)

{
  undefined4 uVar1;
  
  if (param_1[0xb] != 0) {
    uVar1 = (**(code **)(*(int *)param_1[0xb] + 0xa8))(param_1 + 0xc);
    (**(code **)(*param_1 + 0x24))(uVar1);
  }
  return;
}



// ================= 00451690 FUN_00451690 =================

void FUN_00451690(void)

{
  FUN_00443210();
  return;
}



// ================= 00443790 FUN_00443790 =================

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



// ================= 00443ae0 FUN_00443ae0 =================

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



// ================= 00443c00 FUN_00443c00 =================

void __thiscall FUN_00443c00(int *param_1,undefined4 param_2,undefined4 param_3)

{
  if (((DAT_0059edbc != 0) && (param_1[3] != 0)) && (param_1[2] != 0)) {
    (**(code **)(*param_1 + 0x10))(param_2,param_3);
    FUN_00443e00(param_1 + -5,&stack0xffffffe8);
  }
  return;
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



// ================= 00443210 FUN_00443210 =================

void * __thiscall FUN_00443210(void *param_1,byte param_2)

{
  FUN_00443240();
  if ((param_2 & 1) != 0) {
    operator_delete(param_1);
  }
  return param_1;
}



