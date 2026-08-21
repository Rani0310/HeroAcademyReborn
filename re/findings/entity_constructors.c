// ghidra-native-xref 0074ec58 count=2
//    from 00108142 type=DATA in 001080f8 FUN_001080f8
//    from 00107faa type=DATA in 00107f18 FUN_00107f18
// ghidra-native-xref 0074ec90 count=2
//    from 00108146 type=DATA in 001080f8 FUN_001080f8
//    from 00107fb2 type=DATA in 00107f18 FUN_00107f18
// ghidra-native-xref 0074ecc4 count=2
//    from 0010814c type=DATA in 001080f8 FUN_001080f8
//    from 00107fb8 type=DATA in 00107f18 FUN_00107f18
// ghidra-native-xref 0074ec54 count=0
// ghidra-native-xref 0074ec8c count=0
// ghidra-native-xref 0074ecc0 count=0

// ==== 001080f8  FUN_001080f8 ====

undefined4 * FUN_001080f8(undefined4 *param_1)

{
  undefined1 auStack_d0 [16];
  undefined4 *local_c0;
  undefined4 local_bc;
  int *local_b8;
  undefined4 local_b4;
  undefined1 **local_b0;
  int local_ac;
  undefined4 *local_a0;
  undefined4 *local_9c;
  undefined4 *local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_74 = &stack0xfffffff8;
  local_6c = auStack_d0;
  *param_1 = &PTR_FUN_0020e5c4_1_0074ec58;
  param_1[5] = &PTR_FUN_001082ec_1_0074ec90;
  param_1[6] = &PTR_FUN_00108310_1_0074ecc4;
  local_ac = param_1[0x14];
  local_78 = DAT_001082c8 + 0x10815c;
  local_b0 = &local_74;
  local_70 = (DAT_001082cc | 1) + 0x108172;
  local_b4 = 0;
  local_a0 = param_1;
  local_9c = param_1;
  local_98 = param_1;
  __Unwind_SjLj_Register(auStack_94);
  if (local_ac != 0) {
    local_b8 = (int *)local_98[0x14];
    if (local_b8 != (int *)0x0) {
      local_90 = 1;
      (**(code **)(*local_b8 + 4))();
    }
    local_98[0x14] = 0;
  }
  local_90 = 3;
  (**(code **)(local_98[6] + 0x18))(local_98 + 6);
  if (-1 < (int)local_98[0x1c]) {
    local_90 = 4;
    FUN_0019d488(local_98[0x1c]);
  }
  if (local_98[0x1d] != 0) {
    local_90 = 5;
    FUN_000411c4(local_98[8]);
  }
  local_90 = 6;
  FUN_00043b48(local_98 + 6);
  local_90 = 7;
  FUN_00043b28(local_98 + 5);
  local_90 = 0xffffffff;
  local_bc = FUN_0020e678(local_98);
  local_c0 = local_9c;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_c0;
}



// ==== 00107f18  FUN_00107f18 ====

undefined4 * FUN_00107f18(undefined4 *param_1,undefined4 param_2)

{
  undefined1 auStack_d0 [20];
  undefined4 *local_bc;
  undefined4 local_b8;
  undefined4 local_b4;
  undefined1 **local_b0;
  undefined4 *local_ac;
  undefined4 local_a0;
  undefined4 *local_9c;
  undefined4 *local_98;
  undefined1 auStack_94 [4];
  undefined4 local_90;
  undefined *local_7c;
  int local_78;
  undefined1 *local_74;
  int local_70;
  undefined1 *local_6c;
  
  local_a0 = param_2;
  local_9c = param_1;
  local_98 = param_1;
  FUN_0020e600(param_1);
  local_ac = local_98 + 5;
  local_7c = PTR____gxx_personality_sj0_0074c160;
  local_78 = DAT_001080d0 + 0x107f5a;
  local_b0 = &local_74;
  local_70 = (DAT_001080d4 | 1) + 0x107f74;
  local_90 = 1;
  local_b4 = 0;
  local_74 = &stack0xfffffff8;
  local_6c = auStack_d0;
  __Unwind_SjLj_Register(auStack_94);
  FUN_00043694(local_ac);
  local_90 = 2;
  FUN_00043674(local_98 + 6);
  *local_98 = &PTR_FUN_0020e5c4_1_0074ec58;
  local_98[5] = &PTR_FUN_001082ec_1_0074ec90;
  local_98[6] = &PTR_FUN_00108310_1_0074ecc4;
  local_98[8] = local_a0;
  local_98[9] = 0xffffffff;
  local_98[10] = 0xffffffff;
  local_98[0xc] = 0xffffffff;
  *(undefined1 *)(local_98 + 0xd) = 0;
  local_98[0xe] = 0;
  local_98[0xf] = 0;
  local_98[0x10] = 0;
  local_98[0x11] = 0;
  local_90 = 3;
  local_b8 = 0xffffffff;
  FUN_00060374(local_98 + 0x12,0xffffffff,0xffffffff);
  local_98[0x14] = 0;
  local_98[0x15] = 0;
  local_98[0x16] = 0xffffffff;
  local_98[0x17] = 0xffffffff;
  local_98[0x18] = 0;
  local_98[0x19] = 0;
  local_98[0x1b] = 0xffffffff;
  local_98[0x1c] = 0xffffffff;
  local_98[0x1d] = 0;
  local_bc = local_98;
  __Unwind_SjLj_Unregister(auStack_94);
  return local_bc;
}



