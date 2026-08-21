// ==== 0007e1c0  FUN_0007e1c0 ====

undefined4 FUN_0007e1c0(undefined4 param_1)

{
  FUN_0007e2a4();
  return param_1;
}



// ==== 0007e1dc  FUN_0007e1dc ====

void FUN_0007e1dc(undefined4 param_1)

{
  undefined1 auStack_c0 [16];
  undefined4 local_b0;
  undefined1 **local_ac;
  undefined4 local_a8;
  undefined4 local_9c;
  undefined4 local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = auStack_c0;
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_0007e29c + 0x7e212;
  local_ac = &local_74;
  local_70 = (DAT_0007e2a0 | 1) + 0x7e22c;
  local_90 = 1;
  local_b0 = 0;
  local_a8 = param_1;
  local_9c = param_1;
  local_98 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  FUN_0007e1c0(local_a8);
  __ZdlPv(local_98);
  __Unwind_SjLj_Unregister(auStack_94);
  return;
}



// ==== 0013ea58  FUN_0013ea58 ====

undefined4 FUN_0013ea58(undefined4 param_1)

{
  FUN_0013e754();
  return param_1;
}



// ==== 0013ea74  FUN_0013ea74 ====

void FUN_0013ea74(undefined4 param_1)

{
  undefined1 auStack_c0 [16];
  undefined4 local_b0;
  undefined1 **local_ac;
  undefined4 local_a8;
  undefined4 local_9c;
  undefined4 local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = auStack_c0;
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_0013eb34 + 0x13eaaa;
  local_ac = &local_74;
  local_70 = (DAT_0013eb38 | 1) + 0x13eac4;
  local_90 = 1;
  local_b0 = 0;
  local_a8 = param_1;
  local_9c = param_1;
  local_98 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  FUN_0013ea58(local_a8);
  __ZdlPv(local_98);
  __Unwind_SjLj_Unregister(auStack_94);
  return;
}



// ==== 00316160  FUN_00316160 ====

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



// ==== 00315fe4  FUN_00315fe4 ====

undefined4 FUN_00315fe4(undefined4 param_1)

{
  FUN_00315fc4();
  return param_1;
}



// ==== 00316000  FUN_00316000 ====

void FUN_00316000(undefined4 param_1)

{
  undefined1 auStack_c0 [16];
  undefined4 local_b0;
  undefined1 **local_ac;
  undefined4 local_a8;
  undefined4 local_9c;
  undefined4 local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_74 = &stack0xfffffff8;
  local_6c = auStack_c0;
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_003160c0 + 0x316036;
  local_ac = &local_74;
  local_70 = (DAT_003160c4 | 1) + 0x316050;
  local_90 = 1;
  local_b0 = 0;
  local_a8 = param_1;
  local_9c = param_1;
  local_98 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  FUN_00315fe4(local_a8);
  __ZdlPv(local_98);
  __Unwind_SjLj_Unregister(auStack_94);
  return;
}



// ==== 003167ac  FUN_003167ac ====

void FUN_003167ac(int *param_1,undefined4 param_2)

{
  (**(code **)(*param_1 + 0x20))
            (param_1,DAT_003167e0,*(code **)(*param_1 + 0x20),DAT_003167e0,0,param_2);
  return;
}



// ==== 00316308  FUN_00316308 ====

undefined4 FUN_00316308(void)

{
  return 0;
}



// ==== 001f0500  FUN_001f0500 ====

undefined4 FUN_001f0500(int param_1,undefined4 param_2)

{
  undefined4 uVar1;
  
  FUN_001e9c50(param_1,param_2);
  uVar1 = DAT_001f0540;
  *(undefined4 *)(param_1 + 0x24) = DAT_001f0540;
  *(undefined1 *)(param_1 + 0x28) = 1;
  return uVar1;
}



// ==== 001e9c64  FUN_001e9c64 ====

void FUN_001e9c64(int param_1)

{
  *(undefined4 *)(param_1 + 0x18) = 0;
  return;
}



// ==== 0031631c  FUN_0031631c ====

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



// ==== 001f0544  FUN_001f0544 ====

undefined4 FUN_001f0544(void)

{
  return 0;
}



