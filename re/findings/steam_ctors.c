// ==== 0042a580  class=CandidateAction  FUN_0042a580 ====

/* WARNING: Removing unreachable block (ram,0x0042a6c8) */
/* WARNING: Removing unreachable block (ram,0x0042a6f8) */
/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0042a580(undefined4 param_1,undefined4 param_2)

{
  void *pvVar1;
  undefined4 uVar2;
  CCObject *unaff_ESI;
  
  cocos2d::CCObject::CCObject(unaff_ESI);
  *(undefined4 *)(unaff_ESI + 0x14) = param_1;
  *(undefined ***)unaff_ESI = &PTR_copyWithZone_0051d868;
  *(undefined2 *)(unaff_ESI + 0x18) = 0;
  *(undefined4 *)(unaff_ESI + 0x1c) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x20) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x24) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x28) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x2c) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x30) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x34) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x38) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x3c) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x40) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x44) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x48) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x4c) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x50) = 0;
  *(undefined4 *)(unaff_ESI + 0x54) = 0;
  *(undefined4 *)(unaff_ESI + 0x58) = 0;
  *(undefined4 *)(unaff_ESI + 0x60) = 0;
  *(undefined4 *)(unaff_ESI + 0x78) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x8c) = 0;
  *(undefined4 *)(unaff_ESI + 0x90) = 0;
  *(undefined4 *)(unaff_ESI + 0x94) = 0;
  *(undefined4 *)(unaff_ESI + 0x9c) = 0;
  *(undefined4 *)(unaff_ESI + 0xa0) = 0;
  *(undefined4 *)(unaff_ESI + 0xa4) = 0;
  *(undefined4 *)(unaff_ESI + 0xac) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0xb0) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0xb4) = 0;
  *(undefined4 *)(unaff_ESI + 0xb8) = 0;
  *(undefined4 *)(unaff_ESI + 0xbc) = 0;
  unaff_ESI[0xc4] = (CCObject)0x0;
  *(undefined4 *)(unaff_ESI + 200) = param_2;
  pvVar1 = *(void **)(unaff_ESI + 0x50);
  if (pvVar1 != *(void **)(unaff_ESI + 0x54)) {
    memmove(pvVar1,*(void **)(unaff_ESI + 0x54),0);
    *(void **)(unaff_ESI + 0x54) = pvVar1;
  }
  pvVar1 = *(void **)(unaff_ESI + 0xb4);
  if (pvVar1 != *(void **)(unaff_ESI + 0xb8)) {
    memmove(pvVar1,*(void **)(unaff_ESI + 0xb8),0);
    *(void **)(unaff_ESI + 0xb8) = pvVar1;
  }
  uVar2 = _DAT_0052c158;
  *(undefined4 *)(unaff_ESI + 0x7c) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x68) = uVar2;
  *(undefined4 *)(unaff_ESI + 0x84) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x70) = uVar2;
  *(undefined4 *)(unaff_ESI + 0x80) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x6c) = uVar2;
  *(undefined4 *)(unaff_ESI + 0x88) = 0xffffffff;
  *(undefined4 *)(unaff_ESI + 0x74) = uVar2;
  if (*(int *)(unaff_ESI + 0x8c) != *(int *)(unaff_ESI + 0x90)) {
    *(int *)(unaff_ESI + 0x90) = *(int *)(unaff_ESI + 0x8c);
  }
  if (*(int *)(unaff_ESI + 0x9c) != *(int *)(unaff_ESI + 0xa0)) {
    *(int *)(unaff_ESI + 0xa0) = *(int *)(unaff_ESI + 0x9c);
  }
  return;
}



// ==== 0042a750  class=CandidateAction  FUN_0042a750 ====

void __fastcall FUN_0042a750(CCObject *param_1)

{
  undefined4 *puVar1;
  void *_Dst;
  uint uVar2;
  int iVar3;
  uint uVar4;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  puStack_c = &LAB_004f486e;
  local_10 = *unaff_FS_OFFSET;
  uVar2 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  *(undefined ***)param_1 = &PTR_copyWithZone_0051d868;
  local_8 = 4;
  uVar4 = 0;
  if (*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2 != 0) {
    do {
      puVar1 = *(undefined4 **)(*(int *)(param_1 + 0x50) + uVar4 * 4);
      if (puVar1 != (undefined4 *)0x0) {
        (**(code **)*puVar1)(1,uVar2);
      }
      uVar4 = uVar4 + 1;
    } while (uVar4 < (uint)(*(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2));
  }
  uVar2 = 0;
  if (*(int *)(param_1 + 0xb8) - *(int *)(param_1 + 0xb4) >> 2 != 0) {
    do {
      if (*(int *)(*(int *)(param_1 + 0xb4) + uVar2 * 4) != 0) {
        cocos2d::CCObject::release(*(CCObject **)(*(int *)(param_1 + 0xb4) + uVar2 * 4));
      }
      uVar2 = uVar2 + 1;
    } while (uVar2 < (uint)(*(int *)(param_1 + 0xb8) - *(int *)(param_1 + 0xb4) >> 2));
  }
  _Dst = *(void **)(param_1 + 0xb4);
  if (_Dst != *(void **)(param_1 + 0xb8)) {
    memmove(_Dst,*(void **)(param_1 + 0xb8),0);
    *(void **)(param_1 + 0xb8) = _Dst;
  }
  if ((*(int **)(param_1 + 0x60) != (int *)0x0) &&
     (iVar3 = (**(code **)(**(int **)(param_1 + 0x60) + 0x9c))(), iVar3 != 0)) {
    cocos2d::CCNode::removeFromParentAndCleanup(*(CCNode **)(param_1 + 0x60),true);
  }
  if (*(CCObject **)(param_1 + 0x60) != (CCObject *)0x0) {
    cocos2d::CCObject::release(*(CCObject **)(param_1 + 0x60));
    *(undefined4 *)(param_1 + 0x60) = 0;
  }
  if (*(void **)(param_1 + 0xb4) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0xb4));
  }
  *(undefined4 *)(param_1 + 0xb4) = 0;
  *(undefined4 *)(param_1 + 0xb8) = 0;
  *(undefined4 *)(param_1 + 0xbc) = 0;
  if (*(void **)(param_1 + 0x9c) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0x9c));
  }
  *(undefined4 *)(param_1 + 0x9c) = 0;
  *(undefined4 *)(param_1 + 0xa0) = 0;
  *(undefined4 *)(param_1 + 0xa4) = 0;
  if (*(void **)(param_1 + 0x8c) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0x8c));
  }
  *(undefined4 *)(param_1 + 0x8c) = 0;
  *(undefined4 *)(param_1 + 0x90) = 0;
  *(undefined4 *)(param_1 + 0x94) = 0;
  if (*(void **)(param_1 + 0x50) != (void *)0x0) {
    operator_delete(*(void **)(param_1 + 0x50));
  }
  *(undefined4 *)(param_1 + 0x50) = 0;
  *(undefined4 *)(param_1 + 0x54) = 0;
  *(undefined4 *)(param_1 + 0x58) = 0;
  local_8 = 0xffffffff;
  cocos2d::CCObject::~CCObject(param_1);
  *unaff_FS_OFFSET = local_10;
  return;
}



// ==== 00429db0  class=ActionResultInfo  FUN_00429db0 ====

void __fastcall FUN_00429db0(undefined4 *param_1)

{
  *param_1 = &PTR_FUN_0051d87c;
  param_1[0x24] = 0;
  if ((void *)param_1[0x20] != (void *)0x0) {
    operator_delete((void *)param_1[0x20]);
  }
  param_1[0x20] = 0;
  param_1[0x21] = 0;
  param_1[0x22] = 0;
  param_1[0x1f] = 0;
  if ((void *)param_1[0x1b] != (void *)0x0) {
    operator_delete((void *)param_1[0x1b]);
  }
  param_1[0x1b] = 0;
  param_1[0x1c] = 0;
  param_1[0x1d] = 0;
  param_1[0x17] = 0;
  if ((void *)param_1[0x13] != (void *)0x0) {
    operator_delete((void *)param_1[0x13]);
  }
  param_1[0x13] = 0;
  param_1[0x14] = 0;
  param_1[0x15] = 0;
  param_1[0x12] = 0;
  if ((void *)param_1[0xe] != (void *)0x0) {
    operator_delete((void *)param_1[0xe]);
  }
  param_1[0xe] = 0;
  param_1[0xf] = 0;
  param_1[0x10] = 0;
  return;
}



// ==== 00429eb0  class=ActionResultInfo  FUN_00429eb0 ====

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 * FUN_00429eb0(undefined4 *param_1,undefined4 param_2)

{
  undefined4 uVar1;
  uint uVar2;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fb9af;
  local_10 = *unaff_FS_OFFSET;
  uVar2 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  uVar1 = _DAT_0052c158;
  param_1[1] = param_2;
  param_1[4] = uVar1;
  param_1[5] = uVar1;
  *param_1 = &PTR_FUN_0051d87c;
  param_1[2] = 0xffffffff;
  param_1[3] = 0xffffffff;
  param_1[6] = 0xffffffff;
  param_1[7] = 0xffffffff;
  param_1[8] = 0xffffffff;
  param_1[9] = 0xffffffff;
  param_1[10] = 0;
  param_1[0xb] = 0;
  *(undefined2 *)(param_1 + 0xd) = 0;
  param_1[0xc] = 0xffffffff;
  param_2 = 0;
  param_1[0xe] = 0;
  param_1[0xf] = 0;
  param_1[0x10] = 0;
  FUN_00405870(&param_2);
  param_1[0x12] = 0;
  local_8 = 0;
  param_2 = 0;
  param_1[0x13] = 0;
  param_1[0x14] = 0;
  param_1[0x15] = 0;
  FUN_00405870(&param_2);
  param_1[0x17] = 0;
  local_8._0_1_ = 1;
  param_1[0x18] = 0;
  param_1[0x19] = 0;
  *(undefined1 *)(param_1 + 0x1a) = 0;
  param_2 = 0;
  param_1[0x1b] = 0;
  param_1[0x1c] = 0;
  param_1[0x1d] = 0;
  FUN_00405870(&param_2);
  param_1[0x1f] = 0;
  local_8._0_1_ = 2;
  param_2 = 0;
  param_1[0x20] = 0;
  param_1[0x21] = 0;
  param_1[0x22] = 0;
  FUN_00405870(&param_2);
  param_1[0x24] = 0;
  local_8 = CONCAT31(local_8._1_3_,3);
  param_1[0x25] = 0xffffffff;
  param_1[0x26] = 0;
  param_1[0x27] = 0;
  *(undefined2 *)(param_1 + 0x28) = 0;
  param_1[0x2b] = 0;
  param_1[0x2c] = 0;
  *(undefined2 *)(param_1 + 0x2d) = 0;
  param_1[0x2e] = 0xffffffff;
  param_1[0x2f] = 0xffffffff;
  param_1[0x30] = 0xffffffff;
  param_1[0x31] = 0;
  param_1[0x32] = 0;
  param_1[0x34] = 0x3f800000;
  param_1[0x33] = 0;
  param_1[0x35] = 0x3f800000;
  FUN_004092d0(uVar2);
  FUN_004092d0();
  FUN_004092d0();
  FUN_004092d0();
  FUN_0042a050(param_1);
  *unaff_FS_OFFSET = local_10;
  return param_1;
}



// ==== 00455070  class=ActionResultInfo  FUN_00455070 ====

undefined4 * FUN_00455070(undefined4 *param_1)

{
  int *unaff_FS_OFFSET;
  undefined4 local_14;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004f4c71;
  local_10 = *unaff_FS_OFFSET;
  *unaff_FS_OFFSET = (int)&local_10;
  *param_1 = &PTR_FUN_0051d87c;
  local_14 = 0;
  param_1[0xe] = 0;
  param_1[0xf] = 0;
  param_1[0x10] = 0;
  FUN_00405870(&local_14);
  param_1[0x12] = 0;
  local_8 = 0;
  local_14 = 0;
  param_1[0x13] = 0;
  param_1[0x14] = 0;
  param_1[0x15] = 0;
  FUN_00405870(&local_14);
  param_1[0x17] = 0;
  local_8._0_1_ = 1;
  local_14 = 0;
  param_1[0x1b] = 0;
  param_1[0x1c] = 0;
  param_1[0x1d] = 0;
  FUN_00405870(&local_14);
  param_1[0x1f] = 0;
  local_8 = CONCAT31(local_8._1_3_,2);
  local_14 = 0;
  param_1[0x20] = 0;
  param_1[0x21] = 0;
  param_1[0x22] = 0;
  FUN_00405870(&local_14);
  param_1[0x24] = 0;
  *unaff_FS_OFFSET = local_10;
  return param_1;
}



