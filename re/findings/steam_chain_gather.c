================= 0044eb30 FUN_0044eb30 size=1454 =================
callers:
  0044538f  004450d0 FUN_004450d0
  0044ef32  0044eb30 FUN_0044eb30
  004462dd  004460d0 FUN_004460d0
  00447e88  00447cd0 FUN_00447cd0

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


---- raw disasm ----
0044eb30  PUSH EBP
0044eb31  MOV EBP,ESP
0044eb33  PUSH -0x1
0044eb35  PUSH 0x4f9500
0044eb3a  MOV EAX,FS:[0x0]
0044eb40  PUSH EAX
0044eb41  SUB ESP,0x64
0044eb44  PUSH EBX
0044eb45  PUSH ESI
0044eb46  PUSH EDI
0044eb47  MOV EAX,[0x00590580]
0044eb4c  XOR EAX,EBP
0044eb4e  PUSH EAX
0044eb4f  LEA EAX,[EBP + -0xc]
0044eb52  MOV FS:[0x0],EAX
0044eb58  MOV dword ptr [EBP + -0x10],ECX
0044eb5b  MOV EAX,dword ptr [ECX + 0x28]
0044eb5e  PUSH EAX
0044eb5f  CALL 0x0043a940
0044eb64  CMP dword ptr [EBP + 0xc],0x0
0044eb68  MOV EAX,dword ptr [EAX + 0x204]
0044eb6e  MOV dword ptr [EBP + -0x14],EAX
0044eb71  JZ 0x0044f0c8
0044eb77  TEST EAX,EAX
0044eb79  JZ 0x0044f0c8
0044eb7f  MOV EBX,dword ptr [EBP + 0x8]
0044eb82  MOV ECX,EAX
0044eb84  MOV ESI,dword ptr [ECX + 0x30]
0044eb87  MOV ECX,dword ptr [EBX + 0x4]
0044eb8a  SUB ECX,dword ptr [EBX]
0044eb8c  SUB ESI,dword ptr [EBP + 0x14]
0044eb8f  MOV EAX,0x66666667
0044eb94  IMUL ECX
0044eb96  SAR EDX,0x3
0044eb99  MOV EAX,EDX
0044eb9b  SHR EAX,0x1f
0044eb9e  XOR EDI,EDI
0044eba0  ADD EAX,EDX
0044eba2  JZ 0x0044ebd6
0044eba4  MOV ECX,dword ptr [EBX]
0044eba6  MOV dword ptr [EBP + 0x8],ECX
0044eba9  MOV EDX,dword ptr [EBP + 0xc]
0044ebac  MOV EAX,dword ptr [EBP + 0x8]
0044ebaf  CMP dword ptr [EAX],EDX
0044ebb1  JZ 0x0044ec76
0044ebb7  MOV ECX,dword ptr [EBX + 0x4]
0044ebba  SUB ECX,dword ptr [EBX]
0044ebbc  ADD dword ptr [EBP + 0x8],0x14
0044ebc0  MOV EAX,0x66666667
0044ebc5  IMUL ECX
0044ebc7  SAR EDX,0x3
0044ebca  MOV ECX,EDX
0044ebcc  SHR ECX,0x1f
0044ebcf  INC EDI
0044ebd0  ADD ECX,EDX
0044ebd2  CMP EDI,ECX
0044ebd4  JC 0x0044eba9
0044ebd6  MOV ECX,dword ptr [EBP + 0xc]
0044ebd9  FLD float ptr [0x005908d4]
0044ebdf  MOV EDX,dword ptr [EBP + 0x10]
0044ebe2  FSTP float ptr [EBP + -0x54]   ; f32=
0044ebe5  LEA EAX,[EBP + -0x5c]
0044ebe8  MOV EDI,EBX
0044ebea  MOV dword ptr [EBP + -0x5c],ECX
0044ebed  MOV dword ptr [EBP + -0x58],0x3e8
0044ebf4  MOV dword ptr [EBP + -0x50],EDX
0044ebf7  MOV dword ptr [EBP + -0x4c],ESI
0044ebfa  CALL 0x00450ff0
0044ebff  MOV EDI,dword ptr [EBP + 0xc]
0044ec02  PUSH 0x7
0044ec04  PUSH EDI
0044ec05  MOV byte ptr [EBP + 0x13],0x0
0044ec09  CALL 0x0044bb70
0044ec0e  TEST AL,AL
0044ec10  JZ 0x0044ec21
0044ec12  MOV EAX,dword ptr [EDI + 0x2c]
0044ec15  MOV ECX,dword ptr [EBP + -0x10]
0044ec18  CMP EAX,dword ptr [ECX + 0x2c]
0044ec1b  JZ 0x0044ec21
0044ec1d  MOV byte ptr [EBP + 0x13],0x1
0044ec21  MOV EDX,dword ptr [EBP + -0x14]
0044ec24  XOR ESI,ESI
0044ec26  CMP dword ptr [EDX + 0x2c],ESI
0044ec29  JLE 0x0044ec30
0044ec2b  CMP dword ptr [EBP + 0x14],ESI
0044ec2e  JG 0x0044ec34
0044ec30  MOV byte ptr [EBP + 0x13],0x1
0044ec34  MOV EAX,dword ptr [EBX]
0044ec36  MOV EAX,dword ptr [EAX]
0044ec38  MOV dword ptr [EBP + -0x20],EAX
0044ec3b  CMP EAX,ESI
0044ec3d  JNZ 0x0044ec43
0044ec3f  MOV byte ptr [EBP + 0x13],0x1
0044ec43  MOV EAX,dword ptr [EDI + 0x24]
0044ec46  MOV ECX,dword ptr [EBP + -0x10]
0044ec49  MOV ECX,dword ptr [ECX + 0x20]
0044ec4c  CMP EAX,ESI
0044ec4e  JL 0x0044ecb7
0044ec50  MOV EDX,dword ptr [ECX + 0x44]
0044ec53  SUB EDX,dword ptr [ECX + 0x40]
0044ec56  SAR EDX,0x2
0044ec59  CMP EAX,EDX
0044ec5b  JGE 0x0044ecb7
0044ec5d  MOV ECX,dword ptr [ECX + 0x40]
0044ec60  MOV EAX,dword ptr [ECX + EAX*0x4]
0044ec63  CMP EAX,ESI
0044ec65  JZ 0x0044ecb7
0044ec67  MOV EDX,dword ptr [EBP + -0x10]
0044ec6a  MOV ECX,dword ptr [EDX + 0x2c]
0044ec6d  CMP ECX,dword ptr [EAX + 0x2c]
0044ec70  JZ 0x0044ec91
0044ec72  MOV AL,0x1
0044ec74  JMP 0x0044ecb9
0044ec76  MOV EAX,dword ptr [EBX]
0044ec78  MOV EDX,dword ptr [EBP + 0x10]
0044ec7b  LEA EDI,[EDI + EDI*0x4]
0044ec7e  ADD EDI,EDI
0044ec80  ADD EDI,EDI
0044ec82  MOV dword ptr [EDI + EAX*0x1 + 0xc],EDX
0044ec86  MOV EAX,dword ptr [EBX]
0044ec88  MOV dword ptr [EAX + EDI*0x1 + 0x10],ESI
0044ec8c  JMP 0x0044ebff
0044ec91  MOV EAX,dword ptr [EAX + 0x28]
0044ec94  PUSH EAX
0044ec95  MOV dword ptr [EBP + 0x8],EAX
0044ec98  CALL 0x0043a940
0044ec9d  TEST EAX,EAX
0044ec9f  JZ 0x0044ecb7
0044eca1  MOV EAX,dword ptr [EBP + 0x8]
0044eca4  PUSH EAX
0044eca5  CALL 0x0043a940
0044ecaa  TEST byte ptr [EAX + 0x19d],0x80
0044ecb1  JZ 0x0044ecb7
0044ecb3  MOV AL,0x1
0044ecb5  JMP 0x0044ecb9
0044ecb7  XOR AL,AL
0044ecb9  TEST AL,AL
0044ecbb  SETZ CL
0044ecbe  MOV byte ptr [EBP + 0xb],CL
0044ecc1  TEST CL,CL
0044ecc3  JNZ 0x0044ecd2
0044ecc5  MOV EAX,dword ptr [EDI + 0x30]
0044ecc8  CMP EAX,0xa
0044eccb  JZ 0x0044ecfb
0044eccd  CMP EAX,0x9
0044ecd0  JZ 0x0044ecfb
0044ecd2  CMP byte ptr [EBP + 0x13],0x0
0044ecd6  JZ 0x0044ed25
0044ecd8  TEST CL,CL
0044ecda  JZ 0x0044ecfb
0044ecdc  MOV ECX,dword ptr [EBX + 0x4]
0044ecdf  SUB ECX,dword ptr [EBX]
0044ece1  MOV EAX,0x66666667
0044ece6  IMUL ECX
0044ece8  SAR EDX,0x3
0044eceb  MOV ECX,EDX
0044eced  SHR ECX,0x1f
0044ecf0  ADD ECX,EDX
0044ecf2  JZ 0x0044ecfb
0044ecf4  MOV EDI,EBX
0044ecf6  CALL 0x0044f3e0
0044ecfb  MOV ECX,dword ptr [EBX + 0x4]
0044ecfe  SUB ECX,dword ptr [EBX]
0044ed00  MOV EAX,0x66666667
0044ed05  IMUL ECX
0044ed07  SAR EDX,0x3
0044ed0a  MOV EAX,EDX
0044ed0c  SHR EAX,0x1f
0044ed0f  ADD EAX,EDX
0044ed11  MOV ECX,dword ptr [EBP + -0xc]
0044ed14  MOV dword ptr FS:[0x0],ECX
0044ed1b  POP ECX
0044ed1c  POP EDI
0044ed1d  POP ESI
0044ed1e  POP EBX
0044ed1f  MOV ESP,EBP
0044ed21  POP EBP
0044ed22  RET 0x10
0044ed25  MOV dword ptr [EBP + -0x48],ESI
0044ed28  MOV dword ptr [EBP + -0x44],ESI
0044ed2b  MOV dword ptr [EBP + -0x40],ESI
0044ed2e  MOV ECX,dword ptr [EBP + -0x10]
0044ed31  MOV dword ptr [EBP + -0x4],ESI
0044ed34  MOV EAX,dword ptr [EDI + 0x4c]
0044ed37  MOV EDX,dword ptr [EDI + 0x48]
0044ed3a  MOV ECX,dword ptr [ECX + 0x44]
0044ed3d  MOV dword ptr [EBP + -0x2c],EAX
0044ed40  LEA EAX,[EBP + -0x1c]
0044ed43  PUSH EAX
0044ed44  LEA EAX,[EBP + -0x28]
0044ed47  PUSH EAX
0044ed48  MOV EAX,dword ptr [EBP + -0x14]
0044ed4b  MOVZX EDI,byte ptr [EAX + 0x52]
0044ed4f  MOV EAX,dword ptr [EAX + 0x2c]
0044ed52  PUSH EDI
0044ed53  PUSH EAX
0044ed54  LEA EAX,[EBP + -0x30]
0044ed57  MOV dword ptr [EBP + -0x30],EDX
0044ed5a  PUSH EAX
0044ed5b  MOV dword ptr [EBP + -0x1c],ESI
0044ed5e  MOV dword ptr [EBP + -0x18],ESI
0044ed61  MOV dword ptr [EBP + -0x28],ESI
0044ed64  MOV dword ptr [EBP + -0x24],ESI
0044ed67  MOV EDX,dword ptr [ECX]
0044ed69  MOV EDX,dword ptr [EDX + 0x68]
0044ed6c  LEA EAX,[EBP + -0x48]
0044ed6f  PUSH EAX
0044ed70  CALL EDX
0044ed72  XOR EAX,EAX
0044ed74  MOV dword ptr [EBP + -0x38],ESI
0044ed77  MOV dword ptr [EBP + -0x34],EAX
0044ed7a  MOV dword ptr [EBP + -0x30],ESI
0044ed7d  MOV byte ptr [EBP + -0x4],0x1
0044ed81  MOV ECX,dword ptr [EBP + -0x44]
0044ed84  SUB ECX,dword ptr [EBP + -0x48]
0044ed87  MOV dword ptr [EBP + -0x18],ESI
0044ed8a  SAR ECX,0x2
0044ed8d  TEST ECX,ECX
0044ed8f  JZ 0x0044eeed
0044ed95  MOV EDX,dword ptr [EBP + -0x18]
0044ed98  MOV EAX,dword ptr [EBP + -0x48]
0044ed9b  MOV EAX,dword ptr [EAX + EDX*0x4]
0044ed9e  MOV ECX,dword ptr [EBP + -0x10]
0044eda1  MOV ECX,dword ptr [ECX + 0x20]
0044eda4  TEST EAX,EAX
0044eda6  JS 0x0044eed0
0044edac  MOV EDX,dword ptr [ECX + 0x44]
0044edaf  SUB EDX,dword ptr [ECX + 0x40]
0044edb2  SAR EDX,0x2
0044edb5  CMP EAX,EDX
0044edb7  JGE 0x0044eed0
0044edbd  MOV ECX,dword ptr [ECX + 0x40]
0044edc0  MOV EAX,dword ptr [ECX + EAX*0x4]
0044edc3  MOV dword ptr [EBP + 0x10],EAX
0044edc6  TEST EAX,EAX
0044edc8  JZ 0x0044eed0
0044edce  MOV EDI,dword ptr [EBX]
0044edd0  MOV ECX,dword ptr [EBX + 0x4]
0044edd3  SUB ECX,EDI
0044edd5  MOV EAX,0x66666667
0044edda  IMUL ECX
0044eddc  SAR EDX,0x3
0044eddf  MOV EAX,EDX
0044ede1  SHR EAX,0x1f
0044ede4  XOR ESI,ESI
0044ede6  ADD EAX,EDX
0044ede8  JZ 0x0044ee19
0044edea  LEA EBX,[EBX]
0044edf0  MOV ECX,dword ptr [EBP + 0x10]
0044edf3  CMP dword ptr [EDI],ECX
0044edf5  JZ 0x0044eed0
0044edfb  MOV ECX,dword ptr [EBX + 0x4]
0044edfe  SUB ECX,dword ptr [EBX]
0044ee00  MOV EAX,0x66666667
0044ee05  IMUL ECX
0044ee07  SAR EDX,0x3
0044ee0a  MOV EAX,EDX
0044ee0c  SHR EAX,0x1f
0044ee0f  INC ESI
0044ee10  ADD EAX,EDX
0044ee12  ADD EDI,0x14
0044ee15  CMP ESI,EAX
0044ee17  JC 0x0044edf0
0044ee19  MOV ECX,dword ptr [EBP + 0x10]
0044ee1c  FLD float ptr [0x005908d4]
0044ee22  OR EAX,0xffffffff
0044ee25  FSTP float ptr [EBP + -0x54]   ; f32=
0044ee28  MOV dword ptr [EBP + -0x5c],ECX
0044ee2b  MOV ECX,dword ptr [EBP + -0x34]
0044ee2e  SUB ECX,dword ptr [EBP + -0x38]
0044ee31  MOV dword ptr [EBP + -0x50],EAX
0044ee34  MOV dword ptr [EBP + -0x4c],EAX
0044ee37  MOV EAX,0x66666667
0044ee3c  IMUL ECX
0044ee3e  SAR EDX,0x3
0044ee41  MOV ESI,EDX
0044ee43  SHR ESI,0x1f
0044ee46  ADD ESI,EDX
0044ee48  MOV dword ptr [EBP + -0x58],0x3e8
0044ee4f  JZ 0x0044ee89
0044ee51  XOR EDI,EDI
0044ee53  TEST ESI,ESI
0044ee55  JZ 0x0044ee89
0044ee57  MOV EDX,dword ptr [EBP + -0x38]
0044ee5a  MOV dword ptr [EBP + 0x10],EDX
0044ee5d  LEA ECX,[ECX]
0044ee60  MOV ECX,dword ptr [EBP + 0x10]
0044ee63  MOV EDX,dword ptr [EBP + -0x20]
0044ee66  LEA EAX,[EBP + -0x5c]
0044ee69  PUSH EAX
0044ee6a  MOV EAX,dword ptr [EBP + -0x10]
0044ee6d  PUSH ECX
0044ee6e  PUSH EDX
0044ee6f  PUSH EAX
0044ee70  MOV EAX,dword ptr [EBP + 0xc]
0044ee73  CALL 0x0044f0e0
0044ee78  TEST AL,AL
0044ee7a  JNZ 0x0044eff7
0044ee80  ADD dword ptr [EBP + 0x10],0x14
0044ee84  INC EDI
0044ee85  CMP EDI,ESI
0044ee87  JC 0x0044ee60
0044ee89  MOV ECX,dword ptr [EBP + -0x20]
0044ee8c  FLD float ptr [0x005908d4]
0044ee92  OR EAX,0xffffffff
0044ee95  FSTP float ptr [EBP + -0x68]   ; f32=
0044ee98  MOV dword ptr [EBP + -0x64],EAX
0044ee9b  MOV dword ptr [EBP + -0x60],EAX
0044ee9e  LEA EDX,[EBP + -0x5c]
0044eea1  PUSH EDX
0044eea2  MOV EDX,dword ptr [EBP + -0x10]
0044eea5  LEA EAX,[EBP + -0x70]
0044eea8  PUSH EAX
0044eea9  MOV EAX,dword ptr [EBP + 0xc]
0044eeac  PUSH ECX
0044eead  PUSH EDX
0044eeae  MOV dword ptr [EBP + -0x70],0x0
0044eeb5  MOV dword ptr [EBP + -0x6c],0x3e8
0044eebc  CALL 0x0044f0e0
0044eec1  TEST AL,AL
0044eec3  JZ 0x0044eed0
0044eec5  LEA EAX,[EBP + -0x5c]
0044eec8  LEA EDI,[EBP + -0x38]
0044eecb  CALL 0x00450ff0
0044eed0  MOV ECX,dword ptr [EBP + -0x44]
0044eed3  SUB ECX,dword ptr [EBP + -0x48]
0044eed6  MOV EAX,dword ptr [EBP + -0x18]
0044eed9  INC EAX
0044eeda  SAR ECX,0x2
0044eedd  MOV dword ptr [EBP + -0x18],EAX
0044eee0  CMP EAX,ECX
0044eee2  JC 0x0044ed95
0044eee8  MOV EAX,dword ptr [EBP + -0x34]
0044eeeb  XOR ESI,ESI
0044eeed  SUB EAX,dword ptr [EBP + -0x38]
0044eef0  MOV ECX,EAX
0044eef2  MOV EAX,0x66666667
0044eef7  IMUL ECX
0044eef9  SAR EDX,0x3
0044eefc  MOV EAX,EDX
0044eefe  SHR EAX,0x1f
0044ef01  ADD EAX,EDX
0044ef03  JZ 0x0044ef08
0044ef05  DEC dword ptr [EBP + 0x14]
0044ef08  MOV EDX,dword ptr [EBP + -0x14]
0044ef0b  MOV ECX,dword ptr [EDX + 0x3c]
0044ef0e  CMP ECX,EAX
0044ef10  JGE 0x0044ef14
0044ef12  MOV EAX,ECX
0044ef14  CMP EAX,ESI
0044ef16  JBE 0x0044ef3d
0044ef18  MOV ESI,dword ptr [EBP + -0x38]
0044ef1b  MOV EDI,EAX
0044ef1d  LEA ECX,[ECX]
0044ef20  MOV EAX,dword ptr [EBP + 0x14]
0044ef23  MOV ECX,dword ptr [EBP + 0xc]
0044ef26  MOV EDX,dword ptr [ECX + 0x24]
0044ef29  MOV ECX,dword ptr [EBP + -0x10]
0044ef2c  PUSH EAX
0044ef2d  MOV EAX,dword ptr [ESI]
0044ef2f  PUSH EDX
0044ef30  PUSH EAX
0044ef31  PUSH EBX
0044ef32  CALL 0x0044eb30
0044ef37  ADD ESI,0x14
0044ef3a  DEC EDI
0044ef3b  JNZ 0x0044ef20
0044ef3d  CMP byte ptr [EBP + 0xb],0x0
0044ef41  JZ 0x0044efab
0044ef43  MOV ESI,dword ptr [EBX + 0x4]
0044ef46  MOV ECX,ESI
0044ef48  SUB ECX,dword ptr [EBX]
0044ef4a  MOV EAX,0x66666667
0044ef4f  IMUL ECX
0044ef51  SAR EDX,0x3
0044ef54  MOV ECX,EDX
0044ef56  SHR ECX,0x1f
0044ef59  ADD ECX,EDX
0044ef5b  JZ 0x0044efab
0044ef5d  MOV ESI,dword ptr [ESI + -0x14]
0044ef60  TEST ESI,ESI
0044ef62  JZ 0x0044efab
0044ef64  PUSH 0x0
0044ef66  PUSH ESI
0044ef67  CALL 0x0044dbf0
0044ef6c  TEST EAX,EAX
0044ef6e  JLE 0x0044efab
0044ef70  MOV EDX,dword ptr [ESI + 0x38]
0044ef73  MOV dword ptr [EBP + 0xc],EDX
0044ef76  FILD dword ptr [EBP + 0xc]
0044ef79  PUSH 0x0
0044ef7b  PUSH ESI
0044ef7c  FSTP float ptr [EBP + 0x14]
0044ef7f  CALL 0x0044dbf0
0044ef84  MOV dword ptr [EBP + 0xc],EAX
0044ef87  FILD dword ptr [EBP + 0xc]
0044ef8a  FDIVR float ptr [EBP + 0x14]
0044ef8d  FSTP float ptr [EBP + 0xc]
0044ef90  FLD float ptr [EBP + 0xc]
0044ef93  FLD1
0044ef95  FUCOMPP
0044ef97  FNSTSW AX
0044ef99  TEST AH,0x44
0044ef9c  JP 0x0044efab
0044ef9e  MOV EAX,dword ptr [EBX + 0x4]
0044efa1  CMP dword ptr [EBX],EAX
0044efa3  JZ 0x0044efab
0044efa5  ADD EAX,-0x14
0044efa8  MOV dword ptr [EBX + 0x4],EAX
0044efab  MOV ECX,dword ptr [EBX + 0x4]
0044efae  SUB ECX,dword ptr [EBX]
0044efb0  MOV EDI,dword ptr [0x0050e4ac]
0044efb6  MOV EAX,0x66666667
0044efbb  IMUL ECX
0044efbd  MOV EAX,dword ptr [EBP + -0x38]
0044efc0  SAR EDX,0x3
0044efc3  MOV ESI,EDX
0044efc5  SHR ESI,0x1f
0044efc8  ADD ESI,EDX
0044efca  TEST EAX,EAX
0044efcc  JZ 0x0044efd4
0044efce  PUSH EAX
0044efcf  CALL EDI
0044efd1  ADD ESP,0x4
0044efd4  MOV EAX,dword ptr [EBP + -0x48]
0044efd7  TEST EAX,EAX
0044efd9  JZ 0x0044efe1
0044efdb  PUSH EAX
0044efdc  CALL EDI
0044efde  ADD ESP,0x4
0044efe1  MOV EAX,ESI
0044efe3  MOV ECX,dword ptr [EBP + -0xc]
0044efe6  MOV dword ptr FS:[0x0],ECX
0044efed  POP ECX
0044efee  POP EDI
0044efef  POP ESI
0044eff0  POP EBX
0044eff1  MOV ESP,EBP
0044eff3  POP EBP
0044eff4  RET 0x10
0044eff7  MOV ECX,dword ptr [EBP + -0x38]
0044effa  LEA EDX,[EDI + EDI*0x4]
0044effd  LEA EAX,[ECX + EDX*0x4]
0044f000  SUB EAX,ECX
0044f002  MOV ECX,EAX
0044f004  MOV EAX,0x66666667
0044f009  IMUL ECX
0044f00b  MOV EAX,dword ptr [EBP + -0x30]
0044f00e  SAR EDX,0x3
0044f011  MOV EDI,EDX
0044f013  SHR EDI,0x1f
0044f016  ADD EDI,EDX
0044f018  CMP dword ptr [EBP + -0x34],EAX
0044f01b  JNZ 0x0044f068
0044f01d  CMP ESI,0xccccccb
0044f023  JA 0x0044f0bd
0044f029  MOV ECX,EAX
0044f02b  SUB ECX,dword ptr [EBP + -0x38]
0044f02e  MOV EAX,0x66666667
0044f033  IMUL ECX
0044f035  SAR EDX,0x3
0044f038  MOV EAX,EDX
0044f03a  SHR EAX,0x1f
0044f03d  INC ESI
0044f03e  ADD EAX,EDX
0044f040  CMP ESI,EAX
0044f042  JBE 0x0044f068
0044f044  MOV ECX,EAX
0044f046  SHR ECX,0x1
0044f048  MOV EDX,0xccccccc
0044f04d  SUB EDX,ECX
0044f04f  CMP EDX,EAX
0044f051  JNC 0x0044f057
0044f053  XOR EAX,EAX
0044f055  JMP 0x0044f059
0044f057  ADD EAX,ECX
0044f059  CMP EAX,ESI
0044f05b  JNC 0x0044f05f
0044f05d  MOV EAX,ESI
0044f05f  PUSH EAX
0044f060  LEA ECX,[EBP + -0x38]
0044f063  CALL 0x00451160
0044f068  MOV ECX,dword ptr [EBP + -0x34]
0044f06b  TEST ECX,ECX
0044f06d  JZ 0x0044f08c
0044f06f  MOV EAX,dword ptr [EBP + -0x5c]
0044f072  MOV EDX,dword ptr [EBP + -0x58]
0044f075  MOV dword ptr [ECX],EAX
0044f077  MOV EAX,dword ptr [EBP + -0x54]
0044f07a  MOV dword ptr [ECX + 0x4],EDX
0044f07d  MOV EDX,dword ptr [EBP + -0x50]
0044f080  MOV dword ptr [ECX + 0x8],EAX
0044f083  MOV EAX,dword ptr [EBP + -0x4c]
0044f086  MOV dword ptr [ECX + 0xc],EDX
0044f089  MOV dword ptr [ECX + 0x10],EAX
0044f08c  MOV ESI,dword ptr [EBP + -0x38]
0044f08f  ADD ECX,0x14
0044f092  LEA EDX,[EDI + EDI*0x4]
0044f095  LEA EAX,[ECX + -0x14]
0044f098  LEA EDX,[ESI + EDX*0x4]
0044f09b  MOV dword ptr [EBP + -0x34],ECX
0044f09e  CMP EDX,EAX
0044f0a0  JZ 0x0044eed0
0044f0a6  CMP EAX,ECX
0044f0a8  JZ 0x0044eed0
0044f0ae  PUSH ECX
0044f0af  PUSH EDX
0044f0b0  CALL 0x00451540
0044f0b5  ADD ESP,0x8
0044f0b8  JMP 0x0044eed0
0044f0bd  PUSH 0x51aa64   ; "vector<T> too long"
0044f0c2  CALL dword ptr [0x0050e32c]
0044f0c8  XOR EAX,EAX
0044f0ca  MOV ECX,dword ptr [EBP + -0xc]
0044f0cd  MOV dword ptr FS:[0x0],ECX
0044f0d4  POP ECX
0044f0d5  POP EDI
0044f0d6  POP ESI
0044f0d7  POP EBX
0044f0d8  MOV ESP,EBP
0044f0da  POP EBP
0044f0db  RET 0x10

######## direct callees of FUN_0044eb30 ########
================= 0043a940 FUN_0043a940 size=100 =================
callers:
  004433d9  004433d0 FUN_004433d0
  004433e7  004433d0 FUN_004433d0
  004433f6  004433d0 FUN_004433d0
  0044342f  004433d0 FUN_004433d0
  0044bf77  0044bef0 FUN_0044bef0
  0044c040  0044bef0 FUN_0044bef0
  0044c48d  0044bef0 FUN_0044bef0
  0042a1ae  0042a050 FUN_0042a050
  0042a1bd  0042a050 FUN_0042a050
  0042a1cf  0042a050 FUN_0042a050
  0042a1fc  0042a050 FUN_0042a050
  0042a20b  0042a050 FUN_0042a050
  0042a24d  0042a050 FUN_0042a050
  004490ec  004490e0 FUN_004490e0
  0044b803  0044b7d0 FUN_0044b7d0
  0044b813  0044b7d0 FUN_0044b7d0
  0044b844  0044b7d0 FUN_0044b7d0
  0044b8bb  0044b7d0 FUN_0044b7d0
  0044ba91  0044b8d0 FUN_0044b8d0
  0044c6c8  0044c630 FUN_0044c630

undefined4 __thiscall FUN_0043a940(int param_1,int param_2)

{
  FUN_0043ab00();
  if (param_1 != DAT_0059f370) {
    return *(undefined4 *)(DAT_0059f35c + *(int *)(param_1 + 0x10) * 4);
  }
  if ((-1 < param_2) && (param_2 < DAT_0059f360 - DAT_0059f35c >> 2)) {
    return *(undefined4 *)(DAT_0059f35c + param_2 * 4);
  }
  return 0;
}


---- raw disasm ----
0043a940  PUSH EBP
0043a941  MOV EBP,ESP
0043a943  PUSH ECX
0043a944  PUSH EBX
0043a945  PUSH ESI
0043a946  MOV ESI,dword ptr [EBP + 0x8]
0043a949  LEA EBX,[EBP + 0x8]
0043a94c  LEA EAX,[EBP + -0x4]
0043a94f  MOV ECX,0x59f36c
0043a954  CALL 0x0043ab00
0043a959  MOV EAX,dword ptr [EBP + -0x4]
0043a95c  CMP EAX,dword ptr [0x0059f370]
0043a962  JNZ 0x0043a991
0043a964  TEST ESI,ESI
0043a966  JS 0x0043a987
0043a968  MOV ECX,dword ptr [0x0059f360]
0043a96e  MOV EAX,[0x0059f35c]
0043a973  SUB ECX,EAX
0043a975  SAR ECX,0x2
0043a978  CMP ESI,ECX
0043a97a  JGE 0x0043a987
0043a97c  MOV EAX,dword ptr [EAX + ESI*0x4]
0043a97f  POP ESI
0043a980  POP EBX
0043a981  MOV ESP,EBP
0043a983  POP EBP
0043a984  RET 0x4
0043a987  POP ESI
0043a988  XOR EAX,EAX
0043a98a  POP EBX
0043a98b  MOV ESP,EBP
0043a98d  POP EBP
0043a98e  RET 0x4
0043a991  MOV EDX,dword ptr [EAX + 0x10]
0043a994  MOV EAX,[0x0059f35c]
0043a999  MOV EAX,dword ptr [EAX + EDX*0x4]
0043a99c  POP ESI
0043a99d  POP EBX
0043a99e  MOV ESP,EBP
0043a9a0  POP EBP
0043a9a1  RET 0x4

================= 00450ff0 FUN_00450ff0 size=149 =================
callers:
  0044ebfa  0044eb30 FUN_0044eb30
  0044eecb  0044eb30 FUN_0044eb30

void FUN_00450ff0(void)

{
  undefined4 *puVar1;
  undefined4 *puVar2;
  undefined4 *in_EAX;
  uint *unaff_EDI;
  
  puVar1 = (undefined4 *)unaff_EDI[1];
  if ((in_EAX < puVar1) && (puVar2 = (undefined4 *)*unaff_EDI, puVar2 <= in_EAX)) {
    if (puVar1 == (undefined4 *)unaff_EDI[2]) {
      FUN_004510f0();
    }
    puVar1 = (undefined4 *)(*unaff_EDI + (((int)in_EAX - (int)puVar2) / 0x14) * 0x14);
    puVar2 = (undefined4 *)unaff_EDI[1];
    if (puVar2 != (undefined4 *)0x0) {
      *puVar2 = *puVar1;
      puVar2[1] = puVar1[1];
      puVar2[2] = puVar1[2];
      puVar2[3] = puVar1[3];
      puVar2[4] = puVar1[4];
      unaff_EDI[1] = unaff_EDI[1] + 0x14;
      return;
    }
  }
  else {
    if (puVar1 == (undefined4 *)unaff_EDI[2]) {
      FUN_004510f0();
    }
    puVar1 = (undefined4 *)unaff_EDI[1];
    if (puVar1 != (undefined4 *)0x0) {
      *puVar1 = *in_EAX;
      puVar1[1] = in_EAX[1];
      puVar1[2] = in_EAX[2];
      puVar1[3] = in_EAX[3];
      puVar1[4] = in_EAX[4];
    }
  }
  unaff_EDI[1] = unaff_EDI[1] + 0x14;
  return;
}


---- raw disasm ----
00450ff0  MOV ECX,dword ptr [EDI + 0x4]
00450ff3  PUSH ESI
00450ff4  MOV ESI,EAX
00450ff6  CMP ESI,ECX
00450ff8  JNC 0x00451050
00450ffa  MOV EAX,dword ptr [EDI]
00450ffc  CMP EAX,ESI
00450ffe  JA 0x00451050
00451000  SUB ESI,EAX
00451002  MOV EAX,0x66666667
00451007  IMUL ESI
00451009  SAR EDX,0x3
0045100c  MOV ESI,EDX
0045100e  SHR ESI,0x1f
00451011  ADD ESI,EDX
00451013  CMP ECX,dword ptr [EDI + 0x8]
00451016  JNZ 0x0045101f
00451018  MOV ECX,EDI
0045101a  CALL 0x004510f0
0045101f  MOV ECX,dword ptr [EDI]
00451021  LEA EAX,[ESI + ESI*0x4]
00451024  LEA ECX,[ECX + EAX*0x4]
00451027  MOV EAX,dword ptr [EDI + 0x4]
0045102a  TEST EAX,EAX
0045102c  JZ 0x0045107f
0045102e  MOV EDX,dword ptr [ECX]
00451030  MOV dword ptr [EAX],EDX
00451032  MOV EDX,dword ptr [ECX + 0x4]
00451035  MOV dword ptr [EAX + 0x4],EDX
00451038  MOV EDX,dword ptr [ECX + 0x8]
0045103b  MOV dword ptr [EAX + 0x8],EDX
0045103e  MOV EDX,dword ptr [ECX + 0xc]
00451041  MOV dword ptr [EAX + 0xc],EDX
00451044  MOV ECX,dword ptr [ECX + 0x10]
00451047  MOV dword ptr [EAX + 0x10],ECX
0045104a  ADD dword ptr [EDI + 0x4],0x14
0045104e  POP ESI
0045104f  RET
00451050  CMP ECX,dword ptr [EDI + 0x8]
00451053  JNZ 0x0045105c
00451055  MOV ECX,EDI
00451057  CALL 0x004510f0
0045105c  MOV EAX,dword ptr [EDI + 0x4]
0045105f  TEST EAX,EAX
00451061  JZ 0x0045107f
00451063  MOV EDX,dword ptr [ESI]
00451065  MOV dword ptr [EAX],EDX
00451067  MOV ECX,dword ptr [ESI + 0x4]
0045106a  MOV dword ptr [EAX + 0x4],ECX
0045106d  MOV EDX,dword ptr [ESI + 0x8]
00451070  MOV dword ptr [EAX + 0x8],EDX
00451073  MOV ECX,dword ptr [ESI + 0xc]
00451076  MOV dword ptr [EAX + 0xc],ECX
00451079  MOV EDX,dword ptr [ESI + 0x10]
0045107c  MOV dword ptr [EAX + 0x10],EDX
0045107f  ADD dword ptr [EDI + 0x4],0x14
00451083  POP ESI
00451084  RET

================= 0044bb70 FUN_0044bb70 size=360 =================
callers:
  00445e2e  00445cd0 FUN_00445cd0
  0044f51c  0044f440 FUN_0044f440
  0044ec09  0044eb30 FUN_0044eb30
  00446fe9  004460d0 FUN_004460d0
  0044d11c  0044cf10 FUN_0044cf10

uint FUN_0044bb70(int param_1,int param_2)

{
  char cVar1;
  undefined4 *puVar2;
  uint uVar3;
  int iVar4;
  undefined4 *puVar5;
  undefined4 **ppuVar6;
  int *piVar7;
  undefined4 *puVar8;
  uint uVar9;
  int iVar10;
  int iVar11;
  undefined4 *local_14;
  undefined4 *local_10;
  undefined4 *local_c;
  int local_8;
  
  iVar10 = 0;
  local_8 = 0;
  uVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
  if (0 < (int)uVar3) {
    do {
      iVar4 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(iVar10);
      iVar11 = DAT_0059f35c;
      if (iVar4 != 0) {
        puVar2 = *(undefined4 **)(iVar4 + 0x28);
        cVar1 = *(char *)((int)DAT_0059f370[1] + 0x15);
        puVar5 = (undefined4 *)DAT_0059f370[1];
        local_c = DAT_0059f370;
        while (puVar8 = puVar5, cVar1 == '\0') {
          if ((int)puVar8[3] < (int)puVar2) {
            puVar5 = (undefined4 *)puVar8[2];
            puVar8 = local_c;
          }
          else {
            puVar5 = (undefined4 *)*puVar8;
          }
          cVar1 = *(char *)((int)puVar5 + 0x15);
          local_c = puVar8;
        }
        if ((local_c == DAT_0059f370) || ((int)puVar2 < (int)local_c[3])) {
          local_10 = DAT_0059f370;
          ppuVar6 = &local_10;
        }
        else {
          ppuVar6 = &local_c;
        }
        if (*ppuVar6 == DAT_0059f370) {
          if (((int)puVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= (int)puVar2))
          goto LAB_0044bca9;
          iVar4 = *(int *)(DAT_0059f35c + (int)puVar2 * 4);
        }
        else {
          iVar4 = *(int *)(DAT_0059f35c + (*ppuVar6)[4] * 4);
        }
        if (iVar4 != 0) {
          local_c = puVar2;
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if (((int)puVar2 < 0) || (DAT_0059f360 - iVar11 >> 2 <= (int)puVar2)) {
              iVar11 = 0;
            }
            else {
              iVar11 = *(int *)(iVar11 + (int)puVar2 * 4);
            }
          }
          else {
            iVar11 = *(int *)(iVar11 + local_14[4] * 4);
          }
          iVar10 = local_8;
          if (*(int *)(iVar11 + 0x1fc) != 0) {
            iVar10 = FUN_0043a940(puVar2);
            iVar11 = *(int *)(iVar10 + 0x1fc);
            uVar9 = 0;
            uVar3 = *(int *)(iVar11 + 0xc) - *(int *)(iVar11 + 8) >> 2;
            iVar10 = local_8;
            if (uVar3 != 0) {
              piVar7 = *(int **)(iVar11 + 8);
              do {
                if ((*piVar7 != 0) && (*(int *)(*piVar7 + 4) == param_2)) {
                  return CONCAT31((int3)((uint)piVar7 >> 8),1);
                }
                uVar9 = uVar9 + 1;
                piVar7 = piVar7 + 1;
              } while (uVar9 < uVar3);
            }
          }
        }
      }
LAB_0044bca9:
      iVar10 = iVar10 + 1;
      local_8 = iVar10;
      uVar3 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    } while (iVar10 < (int)uVar3);
  }
  return uVar3 & 0xffffff00;
}


---- raw disasm ----
0044bb70  PUSH EBP
0044bb71  MOV EBP,ESP
0044bb73  SUB ESP,0x10
0044bb76  PUSH EBX
0044bb77  PUSH ESI
0044bb78  MOV ESI,dword ptr [EBP + 0x8]
0044bb7b  MOV ECX,dword ptr [ESI + 0x50]
0044bb7e  MOV EAX,dword ptr [ECX]
0044bb80  MOV EDX,dword ptr [EAX + 0x48]
0044bb83  XOR EBX,EBX
0044bb85  PUSH EDI
0044bb86  MOV dword ptr [EBP + -0x4],EBX
0044bb89  CALL EDX
0044bb8b  TEST EAX,EAX
0044bb8d  JLE 0x0044bcc2
0044bb93  MOV ECX,dword ptr [ESI + 0x50]
0044bb96  MOV EAX,dword ptr [ECX]
0044bb98  MOV EDX,dword ptr [EAX + 0x4c]
0044bb9b  PUSH EBX
0044bb9c  CALL EDX
0044bb9e  TEST EAX,EAX
0044bba0  JZ 0x0044bca9
0044bba6  MOV EDX,dword ptr [0x0059f370]
0044bbac  MOV EDI,dword ptr [EAX + 0x28]
0044bbaf  MOV EAX,dword ptr [EDX + 0x4]
0044bbb2  CMP byte ptr [EAX + 0x15],0x0
0044bbb6  MOV ECX,EDX
0044bbb8  JNZ 0x0044bbd4
0044bbba  LEA EBX,[EBX]
0044bbc0  CMP dword ptr [EAX + 0xc],EDI
0044bbc3  JGE 0x0044bbca
0044bbc5  MOV EAX,dword ptr [EAX + 0x8]
0044bbc8  JMP 0x0044bbce
0044bbca  MOV ECX,EAX
0044bbcc  MOV EAX,dword ptr [EAX]
0044bbce  CMP byte ptr [EAX + 0x15],0x0
0044bbd2  JZ 0x0044bbc0
0044bbd4  MOV dword ptr [EBP + -0x8],ECX
0044bbd7  CMP ECX,EDX
0044bbd9  JZ 0x0044bbe5
0044bbdb  CMP EDI,dword ptr [ECX + 0xc]
0044bbde  JL 0x0044bbe5
0044bbe0  LEA EAX,[EBP + -0x8]
0044bbe3  JMP 0x0044bbeb
0044bbe5  MOV dword ptr [EBP + -0xc],EDX
0044bbe8  LEA EAX,[EBP + -0xc]
0044bbeb  MOV EAX,dword ptr [EAX]
0044bbed  CMP EAX,EDX
0044bbef  JNZ 0x0044bc16
0044bbf1  TEST EDI,EDI
0044bbf3  JS 0x0044bca9
0044bbf9  MOV EAX,[0x0059f360]
0044bbfe  MOV ESI,dword ptr [0x0059f35c]
0044bc04  SUB EAX,ESI
0044bc06  SAR EAX,0x2
0044bc09  CMP EDI,EAX
0044bc0b  JGE 0x0044bca9
0044bc11  MOV EAX,dword ptr [ESI + EDI*0x4]
0044bc14  JMP 0x0044bc22
0044bc16  MOV ECX,dword ptr [EAX + 0x10]
0044bc19  MOV ESI,dword ptr [0x0059f35c]
0044bc1f  MOV EAX,dword ptr [ESI + ECX*0x4]
0044bc22  TEST EAX,EAX
0044bc24  JZ 0x0044bca9
0044bc2a  LEA EBX,[EBP + -0x8]
0044bc2d  LEA EAX,[EBP + -0x10]
0044bc30  MOV ECX,0x59f36c
0044bc35  MOV dword ptr [EBP + -0x8],EDI
0044bc38  CALL 0x0043ab00
0044bc3d  MOV EAX,dword ptr [EBP + -0x10]
0044bc40  CMP EAX,dword ptr [0x0059f370]
0044bc46  JNZ 0x0044bc63
0044bc48  TEST EDI,EDI
0044bc4a  JS 0x0044bc5f
0044bc4c  MOV EAX,[0x0059f360]
0044bc51  SUB EAX,ESI
0044bc53  SAR EAX,0x2
0044bc56  CMP EDI,EAX
0044bc58  JGE 0x0044bc5f
0044bc5a  MOV ESI,dword ptr [ESI + EDI*0x4]
0044bc5d  JMP 0x0044bc69
0044bc5f  XOR ESI,ESI
0044bc61  JMP 0x0044bc69
0044bc63  MOV EDX,dword ptr [EAX + 0x10]
0044bc66  MOV ESI,dword ptr [ESI + EDX*0x4]
0044bc69  CMP dword ptr [ESI + 0x1fc],0x0
0044bc70  JZ 0x0044bca6
0044bc72  PUSH EDI
0044bc73  CALL 0x0043a940
0044bc78  MOV EAX,dword ptr [EAX + 0x1fc]
0044bc7e  MOV ECX,dword ptr [EAX + 0xc]
0044bc81  SUB ECX,dword ptr [EAX + 0x8]
0044bc84  XOR EDX,EDX
0044bc86  SAR ECX,0x2
0044bc89  TEST ECX,ECX
0044bc8b  JZ 0x0044bca6
0044bc8d  MOV EAX,dword ptr [EAX + 0x8]
0044bc90  MOV ESI,dword ptr [EAX]
0044bc92  TEST ESI,ESI
0044bc94  JZ 0x0044bc9e
0044bc96  MOV EDI,dword ptr [EBP + 0xc]
0044bc99  CMP dword ptr [ESI + 0x4],EDI
0044bc9c  JZ 0x0044bccd
0044bc9e  INC EDX
0044bc9f  ADD EAX,0x4
0044bca2  CMP EDX,ECX
0044bca4  JC 0x0044bc90
0044bca6  MOV EBX,dword ptr [EBP + -0x4]
0044bca9  MOV ESI,dword ptr [EBP + 0x8]
0044bcac  MOV ECX,dword ptr [ESI + 0x50]
0044bcaf  MOV EAX,dword ptr [ECX]
0044bcb1  MOV EDX,dword ptr [EAX + 0x48]
0044bcb4  INC EBX
0044bcb5  MOV dword ptr [EBP + -0x4],EBX
0044bcb8  CALL EDX
0044bcba  CMP EBX,EAX
0044bcbc  JL 0x0044bb93
0044bcc2  POP EDI
0044bcc3  POP ESI
0044bcc4  XOR AL,AL
0044bcc6  POP EBX
0044bcc7  MOV ESP,EBP
0044bcc9  POP EBP
0044bcca  RET 0x8
0044bccd  POP EDI
0044bcce  POP ESI
0044bccf  MOV AL,0x1
0044bcd1  POP EBX
0044bcd2  MOV ESP,EBP
0044bcd4  POP EBP
0044bcd5  RET 0x8

================= 0044f3e0 FUN_0044f3e0 size=93 =================
callers:
  0044ecf6  0044eb30 FUN_0044eb30

void FUN_0044f3e0(void)

{
  int iVar1;
  int iVar2;
  int *unaff_EDI;
  
  iVar2 = *(int *)(unaff_EDI[1] + -0x14);
  if (iVar2 != 0) {
    iVar1 = FUN_0044dbf0(iVar2,0);
    if (0 < iVar1) {
      iVar1 = *(int *)(iVar2 + 0x38);
      iVar2 = FUN_0044dbf0(iVar2,0);
      if (((float)iVar1 / (float)iVar2 == 1.0) && (*unaff_EDI != unaff_EDI[1])) {
        unaff_EDI[1] = unaff_EDI[1] + -0x14;
      }
    }
  }
  return;
}


---- raw disasm ----
0044f3e0  PUSH EBP
0044f3e1  MOV EBP,ESP
0044f3e3  MOV EAX,dword ptr [EDI + 0x4]
0044f3e6  SUB ESP,0xc
0044f3e9  PUSH ESI
0044f3ea  MOV ESI,dword ptr [EAX + -0x14]
0044f3ed  TEST ESI,ESI
0044f3ef  JZ 0x0044f438
0044f3f1  PUSH 0x0
0044f3f3  PUSH ESI
0044f3f4  CALL 0x0044dbf0
0044f3f9  TEST EAX,EAX
0044f3fb  JLE 0x0044f438
0044f3fd  MOV EAX,dword ptr [ESI + 0x38]
0044f400  MOV dword ptr [EBP + -0x4],EAX
0044f403  FILD dword ptr [EBP + -0x4]   ; f32=
0044f406  PUSH 0x0
0044f408  PUSH ESI
0044f409  FSTP double ptr [EBP + -0xc]   ; f32=
0044f40c  CALL 0x0044dbf0
0044f411  MOV dword ptr [EBP + -0x4],EAX
0044f414  FILD dword ptr [EBP + -0x4]   ; f32=
0044f417  FDIVR double ptr [EBP + -0xc]   ; f32=
0044f41a  FSTP float ptr [EBP + -0x4]   ; f32=
0044f41d  FLD float ptr [EBP + -0x4]   ; f32=
0044f420  FLD1
0044f422  FUCOMPP
0044f424  FNSTSW AX
0044f426  TEST AH,0x44
0044f429  JP 0x0044f438
0044f42b  MOV EAX,dword ptr [EDI + 0x4]
0044f42e  CMP dword ptr [EDI],EAX
0044f430  JZ 0x0044f438
0044f432  ADD EAX,-0x14
0044f435  MOV dword ptr [EDI + 0x4],EAX
0044f438  POP ESI
0044f439  MOV ESP,EBP
0044f43b  POP EBP
0044f43c  RET

================= 0044f0e0 FUN_0044f0e0 size=765 =================
callers:
  0044ee73  0044eb30 FUN_0044eb30
  0044eebc  0044eb30 FUN_0044eb30

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

undefined4 FUN_0044f0e0(int param_1,int param_2,int *param_3,int *param_4)

{
  int iVar1;
  int iVar2;
  int iVar3;
  bool bVar4;
  char cVar5;
  int in_EAX;
  int iVar6;
  uint uVar7;
  uint uVar8;
  uint uVar9;
  uint uVar10;
  float10 fVar11;
  float fVar12;
  CCPoint local_28 [8];
  CCPoint local_20 [8];
  undefined4 local_18;
  int local_14;
  int local_c;
  char local_6;
  char local_5;
  
  iVar3 = param_1;
  local_c = *param_3;
  iVar6 = *(int *)(in_EAX + 0x24);
  iVar1 = *param_4;
  iVar2 = *(int *)(param_1 + 0x20);
  if (((iVar6 < 0) || (*(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2 <= iVar6)) ||
     (iVar6 = *(int *)(*(int *)(iVar2 + 0x40) + iVar6 * 4), iVar6 == 0)) {
LAB_0044f14e:
    bVar4 = false;
  }
  else if (*(int *)(param_1 + 0x2c) == *(int *)(iVar6 + 0x2c)) {
    local_14 = *(undefined4 *)(iVar6 + 0x28);
    iVar6 = FUN_0043a940(local_14);
    if ((iVar6 == 0) || (iVar6 = FUN_0043a940(local_14), (*(byte *)(iVar6 + 0x19d) & 0x80) == 0))
    goto LAB_0044f14e;
    bVar4 = true;
  }
  else {
    bVar4 = true;
  }
  local_6 = !bVar4;
  if (iVar1 == in_EAX) {
    return 0;
  }
  if ((*(int *)(iVar1 + 0x2c) != *(int *)(in_EAX + 0x2c)) &&
     ((iVar6 = FUN_0043a940(*(undefined4 *)(in_EAX + 0x28)), (*(byte *)(iVar6 + 0x19d) & 0x80) == 0
      || (cVar5 = FUN_0044e840(), cVar5 == '\0')))) {
    iVar6 = FUN_0043a940(*(undefined4 *)(iVar1 + 0x28));
    if ((*(byte *)(iVar6 + 0x19d) & 0x80) == 0) {
      return 0;
    }
    cVar5 = FUN_0044e840();
    if (cVar5 == '\0') {
      return 0;
    }
  }
  if (local_6 == '\0') {
    if (*(int *)(iVar1 + 0x30) == 10) {
      return 0;
    }
    if (*(int *)(iVar1 + 0x30) == 9) {
      return 0;
    }
  }
  else {
    cVar5 = FUN_004450d0(*(undefined4 *)(iVar1 + 0x24),0,0);
    if (cVar5 == '\0') {
      return 0;
    }
  }
  local_5 = '\0';
  if ((local_6 == '\0') || (local_c == 0)) goto LAB_0044f275;
  fVar11 = (float10)FUN_0044dfb0();
  if (((float10)1 != fVar11) || (fVar11 = (float10)FUN_0044dfb0(), (float10)_DAT_0052c140 <= fVar11)
     ) {
    fVar11 = (float10)FUN_0044dfb0();
    if ((fVar11 < (float10)_DAT_0052c140) &&
       (fVar11 = (float10)FUN_0044dfb0(), (float10)1 == fVar11)) {
      return 0;
    }
  }
  else {
    local_5 = '\x01';
  }
  if (*(int *)(local_c + 0x30) != 9) {
    if (*(int *)(iVar1 + 0x30) == 9) {
      local_5 = '\x01';
      goto LAB_0044f275;
    }
    if (*(int *)(local_c + 0x30) != 9) goto LAB_0044f275;
  }
  if (*(int *)(iVar1 + 0x30) != 9) {
    return 0;
  }
LAB_0044f275:
  iVar6 = *(int *)(iVar1 + 0x24);
  iVar2 = *(int *)(in_EAX + 0x20);
  if (((iVar6 < 0) || (*(int *)(iVar2 + 0x44) - *(int *)(iVar2 + 0x40) >> 2 <= iVar6)) ||
     (iVar6 = *(int *)(*(int *)(iVar2 + 0x40) + iVar6 * 4), iVar6 == 0)) {
    param_1 = 10000000;
  }
  else if (*(int *)(iVar6 + 0x44) == *(int *)(in_EAX + 0x44)) {
    uVar8 = *(int *)(iVar6 + 0x48) - *(int *)(in_EAX + 0x48);
    uVar7 = *(int *)(iVar6 + 0x4c) - *(int *)(in_EAX + 0x4c);
    uVar9 = (int)uVar8 >> 0x1f;
    uVar10 = (int)uVar7 >> 0x1f;
    param_1 = ((uVar8 ^ uVar9) - uVar9) + ((uVar7 ^ uVar10) - uVar10);
  }
  else {
    param_1 = 10000000;
  }
  if ((param_3[1] < param_1) && (local_5 == '\0')) {
    return 0;
  }
  local_18 = *(undefined4 *)(iVar3 + 0x48);
  local_14 = *(int *)(iVar3 + 0x4c);
  local_c = *(undefined4 *)(iVar3 + 0x4c);
  cocos2d::CCPoint::CCPoint
            (local_28,(float)(*(int *)(param_2 + 0x48) - *(int *)(iVar3 + 0x48)),
             (float)(*(int *)(param_2 + 0x4c) - local_14));
  local_18 = *(undefined4 *)(in_EAX + 0x48);
  local_14 = *(int *)(in_EAX + 0x4c);
  cocos2d::CCPoint::CCPoint
            (local_20,(float)(*(int *)(iVar1 + 0x48) - *(int *)(in_EAX + 0x48)),
             (float)(*(int *)(iVar1 + 0x4c) - local_14));
  fVar12 = cocos2d::ccpAngle(local_28,local_20);
  if ((local_5 == '\0') && ((param_1 == param_3[1] && ((float)param_3[2] < fVar12)))) {
    return 0;
  }
  param_4[2] = (int)fVar12;
  param_4[1] = param_1;
  return 1;
}


---- raw disasm ----
0044f0e0  PUSH EBP
0044f0e1  MOV EBP,ESP
0044f0e3  SUB ESP,0x24
0044f0e6  MOV EDX,dword ptr [EBP + 0x14]
0044f0e9  PUSH EBX
0044f0ea  MOV EBX,EAX
0044f0ec  MOV EAX,dword ptr [EBP + 0x10]
0044f0ef  MOV ECX,dword ptr [EAX]
0044f0f1  MOV EAX,dword ptr [EBX + 0x24]
0044f0f4  PUSH ESI
0044f0f5  MOV ESI,dword ptr [EBP + 0x8]
0044f0f8  PUSH EDI
0044f0f9  MOV EDI,dword ptr [EDX]
0044f0fb  MOV dword ptr [EBP + -0x8],ECX
0044f0fe  MOV ECX,dword ptr [ESI + 0x20]
0044f101  TEST EAX,EAX
0044f103  JS 0x0044f14e
0044f105  MOV EDX,dword ptr [ECX + 0x44]
0044f108  SUB EDX,dword ptr [ECX + 0x40]
0044f10b  SAR EDX,0x2
0044f10e  CMP EAX,EDX
0044f110  JGE 0x0044f14e
0044f112  MOV ECX,dword ptr [ECX + 0x40]
0044f115  MOV EAX,dword ptr [ECX + EAX*0x4]
0044f118  TEST EAX,EAX
0044f11a  JZ 0x0044f14e
0044f11c  MOV EDX,dword ptr [ESI + 0x2c]
0044f11f  CMP EDX,dword ptr [EAX + 0x2c]
0044f122  JZ 0x0044f128
0044f124  MOV AL,0x1
0044f126  JMP 0x0044f150
0044f128  MOV EAX,dword ptr [EAX + 0x28]
0044f12b  PUSH EAX
0044f12c  MOV dword ptr [EBP + -0x10],EAX
0044f12f  CALL 0x0043a940
0044f134  TEST EAX,EAX
0044f136  JZ 0x0044f14e
0044f138  MOV EAX,dword ptr [EBP + -0x10]
0044f13b  PUSH EAX
0044f13c  CALL 0x0043a940
0044f141  TEST byte ptr [EAX + 0x19d],0x80
0044f148  JZ 0x0044f14e
0044f14a  MOV AL,0x1
0044f14c  JMP 0x0044f150
0044f14e  XOR AL,AL
0044f150  TEST AL,AL
0044f152  SETZ byte ptr [EBP + -0x2]
0044f156  CMP EDI,EBX
0044f158  JZ 0x0044f1bb
0044f15a  MOV ECX,dword ptr [EDI + 0x2c]
0044f15d  CMP ECX,dword ptr [EBX + 0x2c]
0044f160  JZ 0x0044f1a2
0044f162  MOV EDX,dword ptr [EBX + 0x28]
0044f165  PUSH EDX
0044f166  CALL 0x0043a940
0044f16b  TEST byte ptr [EAX + 0x19d],0x80
0044f172  JZ 0x0044f182
0044f174  MOV ECX,dword ptr [EDI + 0x24]
0044f177  MOV EDX,ESI
0044f179  CALL 0x0044e840
0044f17e  TEST AL,AL
0044f180  JNZ 0x0044f1a2
0044f182  MOV EAX,dword ptr [EDI + 0x28]
0044f185  PUSH EAX
0044f186  CALL 0x0043a940
0044f18b  TEST byte ptr [EAX + 0x19d],0x80
0044f192  JZ 0x0044f1bb
0044f194  MOV ECX,dword ptr [EBX + 0x24]
0044f197  MOV EDX,ESI
0044f199  CALL 0x0044e840
0044f19e  TEST AL,AL
0044f1a0  JZ 0x0044f1bb
0044f1a2  CMP byte ptr [EBP + -0x2],0x0
0044f1a6  JZ 0x0044f1c6
0044f1a8  MOV EAX,dword ptr [EDI + 0x24]
0044f1ab  PUSH 0x0
0044f1ad  PUSH 0x0
0044f1af  PUSH EAX
0044f1b0  MOV ECX,ESI
0044f1b2  CALL 0x004450d0
0044f1b7  TEST AL,AL
0044f1b9  JNZ 0x0044f1db
0044f1bb  XOR AL,AL
0044f1bd  POP EDI
0044f1be  POP ESI
0044f1bf  POP EBX
0044f1c0  MOV ESP,EBP
0044f1c2  POP EBP
0044f1c3  RET 0x10
0044f1c6  MOV EAX,dword ptr [EDI + 0x30]
0044f1c9  CMP EAX,0xa
0044f1cc  JZ 0x0044f3bb
0044f1d2  CMP EAX,0x9
0044f1d5  JZ 0x0044f3bb
0044f1db  CMP byte ptr [EBP + -0x2],0x0
0044f1df  MOV byte ptr [EBP + -0x1],0x0
0044f1e3  JZ 0x0044f275
0044f1e9  MOV EAX,dword ptr [EBP + -0x8]
0044f1ec  TEST EAX,EAX
0044f1ee  JZ 0x0044f275
0044f1f4  MOV ESI,EAX
0044f1f6  CALL 0x0044dfb0
0044f1fb  FLD1
0044f1fd  FUCOMPP
0044f1ff  FNSTSW AX
0044f201  TEST AH,0x44
0044f204  JP 0x0044f220
0044f206  MOV ESI,EDI
0044f208  CALL 0x0044dfb0
0044f20d  FCOMP float ptr [0x0052c140]
0044f213  FNSTSW AX
0044f215  TEST AH,0x5
0044f218  JP 0x0044f220
0044f21a  MOV byte ptr [EBP + -0x1],0x1
0044f21e  JMP 0x0044f24b
0044f220  MOV ESI,dword ptr [EBP + -0x8]
0044f223  CALL 0x0044dfb0
0044f228  FCOMP float ptr [0x0052c140]
0044f22e  FNSTSW AX
0044f230  TEST AH,0x5
0044f233  JP 0x0044f24b
0044f235  MOV ESI,EDI
0044f237  CALL 0x0044dfb0
0044f23c  FLD1
0044f23e  FUCOMPP
0044f240  FNSTSW AX
0044f242  TEST AH,0x44
0044f245  JNP 0x0044f1bb
0044f24b  MOV ECX,dword ptr [EBP + -0x8]
0044f24e  MOV EAX,dword ptr [ECX + 0x30]
0044f251  MOV ECX,0x9
0044f256  CMP EAX,ECX
0044f258  JZ 0x0044f269
0044f25a  CMP dword ptr [EDI + 0x30],ECX
0044f25d  JNZ 0x0044f265
0044f25f  MOV byte ptr [EBP + -0x1],0x1
0044f263  JMP 0x0044f272
0044f265  CMP EAX,ECX
0044f267  JNZ 0x0044f272
0044f269  CMP dword ptr [EDI + 0x30],ECX
0044f26c  JNZ 0x0044f1bb
0044f272  MOV ESI,dword ptr [EBP + 0x8]
0044f275  MOV EAX,dword ptr [EDI + 0x24]
0044f278  MOV ECX,dword ptr [EBX + 0x20]
0044f27b  TEST EAX,EAX
0044f27d  JS 0x0044f296
0044f27f  MOV EDX,dword ptr [ECX + 0x44]
0044f282  SUB EDX,dword ptr [ECX + 0x40]
0044f285  SAR EDX,0x2
0044f288  CMP EAX,EDX
0044f28a  JGE 0x0044f296
0044f28c  MOV ECX,dword ptr [ECX + 0x40]
0044f28f  MOV EAX,dword ptr [ECX + EAX*0x4]
0044f292  TEST EAX,EAX
0044f294  JNZ 0x0044f29f
0044f296  MOV dword ptr [EBP + 0x8],0x989680
0044f29d  JMP 0x0044f2e0
0044f29f  MOV EDX,dword ptr [EAX + 0x44]
0044f2a2  CMP EDX,dword ptr [EBX + 0x44]
0044f2a5  JZ 0x0044f2b0
0044f2a7  MOV dword ptr [EBP + 0x8],0x989680
0044f2ae  JMP 0x0044f2e0
0044f2b0  MOV ECX,dword ptr [EAX + 0x48]
0044f2b3  MOV EDX,dword ptr [EAX + 0x48]
0044f2b6  SUB EDX,dword ptr [EBX + 0x48]
0044f2b9  MOV dword ptr [EBP + -0x14],ECX
0044f2bc  MOV ECX,dword ptr [EAX + 0x4c]
0044f2bf  MOV EAX,ECX
0044f2c1  SUB ECX,dword ptr [EBX + 0x4c]
0044f2c4  MOV dword ptr [EBP + -0x10],EAX
0044f2c7  MOV EAX,EDX
0044f2c9  CDQ
0044f2ca  MOV dword ptr [EBP + -0x10],ECX
0044f2cd  MOV ECX,EAX
0044f2cf  MOV EAX,dword ptr [EBP + -0x10]
0044f2d2  XOR ECX,EDX
0044f2d4  SUB ECX,EDX
0044f2d6  CDQ
0044f2d7  XOR EAX,EDX
0044f2d9  SUB EAX,EDX
0044f2db  ADD ECX,EAX
0044f2dd  MOV dword ptr [EBP + 0x8],ECX
0044f2e0  MOV ECX,dword ptr [EBP + 0x8]
0044f2e3  MOV EDX,dword ptr [EBP + 0x10]
0044f2e6  CMP ECX,dword ptr [EDX + 0x4]
0044f2e9  JLE 0x0044f2f5
0044f2eb  CMP byte ptr [EBP + -0x1],0x0
0044f2ef  JZ 0x0044f1bb
0044f2f5  MOV EDX,dword ptr [EBP + 0xc]
0044f2f8  MOV EAX,dword ptr [EDX + 0x48]
0044f2fb  MOV ECX,dword ptr [ESI + 0x48]
0044f2fe  MOV dword ptr [EBP + -0x14],EAX
0044f301  MOV EAX,dword ptr [EDX + 0x4c]
0044f304  MOV dword ptr [EBP + -0x14],ECX
0044f307  MOV ECX,dword ptr [ESI + 0x4c]
0044f30a  MOV dword ptr [EBP + -0x10],ECX
0044f30d  MOV ECX,dword ptr [EDX + 0x48]
0044f310  MOV EDX,EAX
0044f312  SUB EAX,dword ptr [EBP + -0x10]
0044f315  MOV dword ptr [EBP + -0x8],EDX
0044f318  MOV EDX,dword ptr [ESI + 0x48]
0044f31b  MOV ESI,dword ptr [ESI + 0x4c]
0044f31e  MOV dword ptr [EBP + 0xc],EAX
0044f321  FILD dword ptr [EBP + 0xc]
0044f324  SUB ECX,EDX
0044f326  SUB ESP,0x8
0044f329  MOV dword ptr [EBP + 0xc],ECX
0044f32c  FSTP float ptr [ESP + 0x4]
0044f330  MOV dword ptr [EBP + -0x8],ESI
0044f333  FILD dword ptr [EBP + 0xc]
0044f336  MOV ESI,dword ptr [0x0050e804]
0044f33c  LEA ECX,[EBP + -0x24]
0044f33f  FSTP float ptr [ESP]
0044f342  CALL ESI
0044f344  MOV EAX,dword ptr [EDI + 0x48]
0044f347  MOV ECX,dword ptr [EBX + 0x48]
0044f34a  MOV EDX,dword ptr [EBX + 0x4c]
0044f34d  MOV dword ptr [EBP + -0x14],EAX
0044f350  MOV EAX,dword ptr [EDI + 0x4c]
0044f353  MOV dword ptr [EBP + -0x14],ECX
0044f356  MOV ECX,dword ptr [EDI + 0x48]
0044f359  MOV EDI,EAX
0044f35b  SUB EAX,EDX
0044f35d  MOV dword ptr [EBP + 0xc],EAX
0044f360  FILD dword ptr [EBP + 0xc]
0044f363  MOV dword ptr [EBP + -0x10],EDI
0044f366  MOV EDI,dword ptr [EBX + 0x48]
0044f369  SUB ECX,EDI
0044f36b  SUB ESP,0x8
0044f36e  MOV dword ptr [EBP + 0xc],ECX
0044f371  FSTP float ptr [ESP + 0x4]
0044f375  FILD dword ptr [EBP + 0xc]
0044f378  MOV EBX,EDX
0044f37a  LEA ECX,[EBP + -0x1c]
0044f37d  MOV dword ptr [EBP + -0x10],EBX
0044f380  FSTP float ptr [ESP]
0044f383  CALL ESI
0044f385  LEA EDX,[EBP + -0x1c]
0044f388  PUSH EDX
0044f389  LEA EAX,[EBP + -0x24]
0044f38c  PUSH EAX
0044f38d  CALL dword ptr [0x0050e918]
0044f393  FSTP float ptr [EBP + 0xc]
0044f396  FLD float ptr [EBP + 0xc]
0044f399  ADD ESP,0x8
0044f39c  CMP byte ptr [EBP + -0x1],0x0
0044f3a0  JNZ 0x0044f3c6
0044f3a2  MOV EAX,dword ptr [EBP + 0x10]
0044f3a5  MOV ECX,dword ptr [EBP + 0x8]
0044f3a8  CMP ECX,dword ptr [EAX + 0x4]
0044f3ab  JNZ 0x0044f3c6
0044f3ad  FLD float ptr [EAX + 0x8]
0044f3b0  FCOMP
0044f3b2  FNSTSW AX
0044f3b4  TEST AH,0x5
0044f3b7  JP 0x0044f3c6
0044f3b9  FSTP ST0
0044f3bb  XOR AL,AL
0044f3bd  POP EDI
0044f3be  POP ESI
0044f3bf  POP EBX
0044f3c0  MOV ESP,EBP
0044f3c2  POP EBP
0044f3c3  RET 0x10
0044f3c6  MOV EAX,dword ptr [EBP + 0x14]
0044f3c9  MOV EDX,dword ptr [EBP + 0x8]
0044f3cc  FSTP float ptr [EAX + 0x8]
0044f3cf  POP EDI
0044f3d0  POP ESI
0044f3d1  MOV dword ptr [EAX + 0x4],EDX
0044f3d4  MOV AL,0x1
0044f3d6  POP EBX
0044f3d7  MOV ESP,EBP
0044f3d9  POP EBP
0044f3da  RET 0x10

================= 0044dbf0 FUN_0044dbf0 size=366 =================
callers:
  004778c8  00477630 FUN_00477630
  004778e3  00477630 FUN_00477630
  0044c00c  0044bef0 FUN_0044bef0
  0044c438  0044bef0 FUN_0044bef0
  0042a098  0042a050 FUN_0042a050
  0042a0b4  0042a050 FUN_0042a050
  0042a0ce  0042a050 FUN_0042a050
  0042a0de  0042a050 FUN_0042a050
  0042a0ef  0042a050 FUN_0042a050
  00449132  004490e0 FUN_004490e0
  0044918a  00449180 FUN_00449180
  0044c6dc  0044c630 FUN_0044c630
  0044c6e8  0044c630 FUN_0044c630
  0044dfb9  0044dfb0 FUN_0044dfb0
  0044dfd7  0044dfb0 FUN_0044dfb0
  0048836a  00488330 FUN_00488330
  0045f8df  0045f7a0 FUN_0045f7a0
  0046e6c9  0046e6c0 FUN_0046e6c0
  0046e6e5  0046e6c0 FUN_0046e6c0
  0042a328  0042a2e0 FUN_0042a2e0

/* WARNING: Globals starting with '_' overlap smaller symbols at the same address */

void FUN_0044dbf0(int param_1,char param_2)

{
  undefined4 uVar1;
  int iVar2;
  int iVar3;
  int local_14;
  int local_10;
  int local_8;
  
  iVar2 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_8 = *(int *)(iVar2 + 0x134);
  if (*(int *)(param_1 + 0x50) != 0) {
    local_10 = 0;
    iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < iVar2) {
      do {
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(local_10);
        if (iVar2 != 0) {
          iVar2 = *(int *)(iVar2 + 0x28);
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if ((iVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar2)) goto LAB_0044dd07;
            iVar2 = *(int *)(DAT_0059f35c + iVar2 * 4);
          }
          else {
            iVar2 = *(int *)(DAT_0059f35c + *(int *)(local_14 + 0x10) * 4);
          }
          if (((iVar2 != 0) && (*(int *)(iVar2 + 8) - 1U < 2)) && (*(int *)(iVar2 + 0x1fc) != 0)) {
            uVar1 = *(undefined4 *)(param_1 + 0x28);
            FUN_0043a940(uVar1);
            FUN_0048ce00(0x3f800000);
            iVar2 = FUN_004f30a0();
            if ((param_2 == '\0') || (iVar3 = FUN_0043a940(uVar1), *(int *)(iVar3 + 0x134) < iVar2))
            {
              iVar3 = FUN_0043a940(uVar1);
              local_8 = local_8 + (iVar2 - *(int *)(iVar3 + 0x134));
            }
          }
        }
LAB_0044dd07:
        local_10 = local_10 + 1;
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (local_10 < iVar2);
    }
  }
  FUN_00436ff0((float)(*(int *)(param_1 + 0x60) + local_8) / (float)_DAT_0052c258 +
               (float)_DAT_0052c130);
  FUN_004f30a0();
  return;
}


---- raw disasm ----
0044dbf0  PUSH EBP
0044dbf1  MOV EBP,ESP
0044dbf3  SUB ESP,0x14
0044dbf6  PUSH EDI
0044dbf7  MOV EDI,dword ptr [EBP + 0x8]
0044dbfa  MOV EAX,dword ptr [EDI + 0x28]
0044dbfd  PUSH EAX
0044dbfe  CALL 0x0043a940
0044dc03  CMP dword ptr [EDI + 0x50],0x0
0044dc07  MOV ECX,dword ptr [EAX + 0x134]
0044dc0d  MOV dword ptr [EBP + -0x4],ECX
0044dc10  JZ 0x0044dd22
0044dc16  MOV ECX,dword ptr [EDI + 0x50]
0044dc19  MOV EDX,dword ptr [ECX]
0044dc1b  MOV EAX,dword ptr [EDX + 0x48]
0044dc1e  PUSH ESI
0044dc1f  XOR ESI,ESI
0044dc21  MOV dword ptr [EBP + -0xc],ESI
0044dc24  CALL EAX
0044dc26  TEST EAX,EAX
0044dc28  JLE 0x0044dd21
0044dc2e  PUSH EBX
0044dc2f  NOP
0044dc30  MOV ECX,dword ptr [EDI + 0x50]
0044dc33  MOV EDX,dword ptr [ECX]
0044dc35  MOV EAX,dword ptr [EDX + 0x4c]
0044dc38  PUSH ESI
0044dc39  CALL EAX
0044dc3b  TEST EAX,EAX
0044dc3d  JZ 0x0044dd07
0044dc43  MOV ESI,dword ptr [EAX + 0x28]
0044dc46  LEA EBX,[EBP + -0x8]
0044dc49  LEA EAX,[EBP + -0x10]
0044dc4c  MOV ECX,0x59f36c
0044dc51  MOV dword ptr [EBP + -0x8],ESI
0044dc54  CALL 0x0043ab00
0044dc59  MOV EAX,dword ptr [EBP + -0x10]
0044dc5c  CMP EAX,dword ptr [0x0059f370]
0044dc62  JNZ 0x0044dc89
0044dc64  TEST ESI,ESI
0044dc66  JS 0x0044dd07
0044dc6c  MOV ECX,dword ptr [0x0059f360]
0044dc72  MOV EAX,[0x0059f35c]
0044dc77  SUB ECX,EAX
0044dc79  SAR ECX,0x2
0044dc7c  CMP ESI,ECX
0044dc7e  JGE 0x0044dd07
0044dc84  MOV EAX,dword ptr [EAX + ESI*0x4]
0044dc87  JMP 0x0044dc94
0044dc89  MOV EDX,dword ptr [EAX + 0x10]
0044dc8c  MOV EAX,[0x0059f35c]
0044dc91  MOV EAX,dword ptr [EAX + EDX*0x4]
0044dc94  TEST EAX,EAX
0044dc96  JZ 0x0044dd07
0044dc98  MOV ECX,dword ptr [EAX + 0x8]
0044dc9b  DEC ECX
0044dc9c  CMP ECX,0x1
0044dc9f  JA 0x0044dd07
0044dca1  MOV EAX,dword ptr [EAX + 0x1fc]
0044dca7  MOV dword ptr [EBP + -0x14],EAX
0044dcaa  TEST EAX,EAX
0044dcac  JZ 0x0044dd07
0044dcae  MOV ESI,dword ptr [EDI + 0x28]
0044dcb1  PUSH ESI
0044dcb2  CALL 0x0043a940
0044dcb7  FILD dword ptr [EAX + 0x134]
0044dcbd  PUSH ECX
0044dcbe  MOV ECX,dword ptr [EBP + -0x14]
0044dcc1  FSTP float ptr [EBP + -0x8]   ; f32=
0044dcc4  LEA EDX,[EBP + -0x8]
0044dcc7  FLD1
0044dcc9  MOV EDI,0x1
0044dcce  XOR EBX,EBX
0044dcd0  FSTP float ptr [ESP]
0044dcd3  CALL 0x0048ce00
0044dcd8  FLD float ptr [EBP + -0x8]   ; f32=
0044dcdb  CALL 0x004f30a0
0044dce0  MOV EDI,EAX
0044dce2  CMP byte ptr [EBP + 0xc],BL
0044dce5  JZ 0x0044dcf5
0044dce7  PUSH ESI
0044dce8  CALL 0x0043a940
0044dced  CMP EDI,dword ptr [EAX + 0x134]
0044dcf3  JLE 0x0044dd04
0044dcf5  PUSH ESI
0044dcf6  CALL 0x0043a940
0044dcfb  SUB EDI,dword ptr [EAX + 0x134]
0044dd01  ADD dword ptr [EBP + -0x4],EDI
0044dd04  MOV EDI,dword ptr [EBP + 0x8]
0044dd07  MOV ECX,dword ptr [EDI + 0x50]
0044dd0a  MOV ESI,dword ptr [EBP + -0xc]
0044dd0d  MOV EDX,dword ptr [ECX]
0044dd0f  MOV EAX,dword ptr [EDX + 0x48]
0044dd12  INC ESI
0044dd13  MOV dword ptr [EBP + -0xc],ESI
0044dd16  CALL EAX
0044dd18  CMP ESI,EAX
0044dd1a  JL 0x0044dc30
0044dd20  POP EBX
0044dd21  POP ESI
0044dd22  MOV ECX,dword ptr [EDI + 0x60]
0044dd25  ADD ECX,dword ptr [EBP + -0x4]
0044dd28  MOV dword ptr [EBP + 0xc],ECX
0044dd2b  FILD dword ptr [EBP + 0xc]
0044dd2e  PUSH ECX
0044dd2f  FDIV double ptr [0x0052c258]
0044dd35  FADD double ptr [0x0052c130]
0044dd3b  FSTP float ptr [EBP + 0xc]
0044dd3e  FLD float ptr [EBP + 0xc]
0044dd41  FSTP float ptr [ESP]
0044dd44  CALL 0x00436ff0
0044dd49  FMUL double ptr [0x0052c258]
0044dd4f  ADD ESP,0x4
0044dd52  CALL 0x004f30a0
0044dd57  POP EDI
0044dd58  MOV ESP,EBP
0044dd5a  POP EBP
0044dd5b  RET 0x8

================= EXTERNAL:0000030c operator_delete size=0 =================
callers:
  0050e4ac  (none)
  004d386d  004d3850 FUN_004d3850
  004af8ca  004af850 FUN_004af850
  004c7a88  004c7850 FUN_004c7850
  0043d862  0043d850 FUN_0043d850
  004c7d05  004c7850 FUN_004c7850
  00497859  00497840 FUN_00497840
  004c7aa9  004c7850 FUN_004c7850
  0040dbad  0040d840 FUN_0040d840
  0040dc3c  0040d840 FUN_0040d840
  0040dc7f  0040d840 FUN_0040d840
  0040dc60  0040d840 FUN_0040d840
  0040dbcb  0040d840 FUN_0040d840
  0049d896  0049d870 FUN_0049d870
  0040dc10  0040d840 FUN_0040d840
  004078c0  00407870 FUN_00407870
  004078a0  00407870 FUN_00407870
  00401881  00401860 FUN_00401860
  00401831  00401810 FUN_00401810
  004dba64  004db800 FUN_004db800
(decompile failed)
---- raw disasm ----

================= 00451160 FUN_00451160 size=225 =================
callers:
  0044f063  0044eb30 FUN_0044eb30
  00451154  004510f0 FUN_004510f0

void __thiscall FUN_00451160(int *param_1,uint param_2)

{
  int iVar1;
  int iVar2;
  int iVar3;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004f4cb0;
  local_10 = *unaff_FS_OFFSET;
  *unaff_FS_OFFSET = (int)&local_10;
  if (param_2 < 0xccccccd) {
    if ((uint)((param_1[2] - *param_1) / 0x14) < param_2) {
      iVar1 = FUN_00451260();
      local_8 = 0;
      FUN_00451340(param_2);
      iVar3 = *param_1;
      iVar2 = param_1[1] - iVar3;
      if (iVar3 != 0) {
        for (; iVar3 != param_1[1]; iVar3 = iVar3 + 0x14) {
        }
        operator_delete((void *)*param_1);
      }
      param_1[2] = iVar1 + param_2 * 0x14;
      param_1[1] = iVar1 + (iVar2 / 0x14) * 0x14;
      *param_1 = iVar1;
    }
    *unaff_FS_OFFSET = local_10;
    return;
  }
                    /* WARNING: Subroutine does not return */
  std::_Xlength_error("vector<T> too long");
}


---- raw disasm ----
00451160  PUSH EBP
00451161  MOV EBP,ESP
00451163  PUSH -0x1
00451165  PUSH 0x4f4cb0
0045116a  MOV EAX,FS:[0x0]
00451170  PUSH EAX
00451171  SUB ESP,0x8
00451174  PUSH EBX
00451175  PUSH ESI
00451176  PUSH EDI
00451177  MOV EAX,[0x00590580]
0045117c  XOR EAX,EBP
0045117e  PUSH EAX
0045117f  LEA EAX,[EBP + -0xc]
00451182  MOV FS:[0x0],EAX
00451188  MOV dword ptr [EBP + -0x10],ESP
0045118b  MOV ESI,ECX
0045118d  MOV ECX,dword ptr [EBP + 0x8]
00451190  CMP ECX,0xccccccc
00451196  JBE 0x004511a3
00451198  PUSH 0x51aa64   ; "vector<T> too long"
0045119d  CALL dword ptr [0x0050e32c]
004511a3  MOV EDX,dword ptr [ESI + 0x8]
004511a6  SUB EDX,dword ptr [ESI]
004511a8  MOV EAX,0x66666667
004511ad  IMUL EDX
004511af  SAR EDX,0x3
004511b2  MOV EAX,EDX
004511b4  SHR EAX,0x1f
004511b7  ADD EAX,EDX
004511b9  CMP EAX,ECX
004511bb  JNC 0x0045122d
004511bd  CALL 0x00451260
004511c2  MOV dword ptr [EBP + -0x4],0x0
004511c9  MOV EDI,dword ptr [EBP + 0x8]
004511cc  MOV EDX,dword ptr [ESI + 0x4]
004511cf  MOV ECX,dword ptr [ESI]
004511d1  PUSH EDI
004511d2  MOV dword ptr [EBP + -0x14],EAX
004511d5  CALL 0x00451340
004511da  MOV EBX,dword ptr [ESI]
004511dc  MOV ECX,dword ptr [ESI + 0x4]
004511df  SUB ECX,EBX
004511e1  MOV EAX,0x66666667
004511e6  IMUL ECX
004511e8  SAR EDX,0x3
004511eb  MOV EDI,EDX
004511ed  SHR EDI,0x1f
004511f0  ADD ESP,0x4
004511f3  ADD EDI,EDX
004511f5  TEST EBX,EBX
004511f7  JZ 0x00451213
004511f9  MOV EAX,dword ptr [ESI + 0x4]
004511fc  CMP EBX,EAX
004511fe  JZ 0x00451207
00451200  ADD EBX,0x14
00451203  CMP EBX,EAX
00451205  JNZ 0x00451200
00451207  MOV ECX,dword ptr [ESI]
00451209  PUSH ECX
0045120a  CALL dword ptr [0x0050e4ac]
00451210  ADD ESP,0x4
00451213  MOV EAX,dword ptr [EBP + 0x8]
00451216  LEA EDX,[EAX + EAX*0x4]
00451219  MOV EAX,dword ptr [EBP + -0x14]
0045121c  LEA ECX,[EAX + EDX*0x4]
0045121f  LEA EDX,[EDI + EDI*0x4]
00451222  MOV dword ptr [ESI + 0x8],ECX
00451225  LEA ECX,[EAX + EDX*0x4]
00451228  MOV dword ptr [ESI + 0x4],ECX
0045122b  MOV dword ptr [ESI],EAX
0045122d  MOV ECX,dword ptr [EBP + -0xc]
00451230  MOV dword ptr FS:[0x0],ECX
00451237  POP ECX
00451238  POP EDI
00451239  POP ESI
0045123a  POP EBX
0045123b  MOV ESP,EBP
0045123d  POP EBP
0045123e  RET 0x4

================= 00451540 FUN_00451540 size=299 =================
callers:
  0044f0b0  0044eb30 FUN_0044eb30

void FUN_00451540(undefined4 *param_1,undefined4 *param_2)

{
  undefined4 uVar1;
  undefined4 uVar2;
  undefined4 uVar3;
  undefined4 uVar4;
  undefined4 uVar5;
  int iVar6;
  int iVar7;
  int iVar8;
  int iVar9;
  int in_EAX;
  undefined4 *puVar10;
  undefined4 *puVar11;
  undefined4 *puVar12;
  undefined4 *puVar13;
  int local_8;
  
  iVar7 = ((int)param_2 - (int)param_1) / 0x14;
  iVar6 = (in_EAX - (int)param_1) / 0x14;
  iVar9 = iVar6;
  local_8 = iVar7;
  while (iVar8 = iVar9, iVar8 != 0) {
    iVar9 = local_8 % iVar8;
    local_8 = iVar8;
  }
  if ((local_8 < iVar7) && (0 < local_8)) {
    puVar10 = param_1 + local_8 * 5;
    do {
      puVar12 = param_1;
      puVar13 = puVar10;
      if (puVar10 + iVar6 * 5 != param_2) {
        puVar12 = puVar10 + iVar6 * 5;
      }
      do {
        puVar11 = puVar12;
        uVar1 = puVar13[2];
        uVar2 = *puVar13;
        uVar3 = puVar13[1];
        uVar4 = puVar13[3];
        uVar5 = puVar13[4];
        *puVar13 = *puVar11;
        puVar13[1] = puVar11[1];
        puVar13[2] = puVar11[2];
        puVar13[3] = puVar11[3];
        puVar13[4] = puVar11[4];
        *puVar11 = uVar2;
        puVar11[1] = uVar3;
        puVar11[2] = uVar1;
        puVar11[3] = uVar4;
        puVar11[4] = uVar5;
        iVar7 = ((int)param_2 - (int)puVar11) / 0x14;
        if (iVar6 < iVar7) {
          puVar12 = puVar11 + iVar6 * 5;
        }
        else {
          puVar12 = param_1 + (iVar6 - iVar7) * 5;
        }
        puVar13 = puVar11;
      } while (puVar12 != puVar10);
      local_8 = local_8 + -1;
      puVar10 = puVar10 + -5;
    } while (0 < local_8);
  }
  return;
}


---- raw disasm ----
00451540  PUSH EBP
00451541  MOV EBP,ESP
00451543  SUB ESP,0x20
00451546  PUSH EBX
00451547  MOV EBX,dword ptr [EBP + 0xc]
0045154a  PUSH ESI
0045154b  MOV ESI,dword ptr [EBP + 0x8]
0045154e  SUB EAX,ESI
00451550  MOV ECX,EAX
00451552  MOV EAX,0x66666667
00451557  IMUL ECX
00451559  SAR EDX,0x3
0045155c  PUSH EDI
0045155d  MOV EDI,EDX
0045155f  SHR EDI,0x1f
00451562  ADD EDI,EDX
00451564  MOV ECX,EBX
00451566  SUB ECX,ESI
00451568  MOV EAX,0x66666667
0045156d  IMUL ECX
0045156f  SAR EDX,0x3
00451572  MOV ECX,EDX
00451574  SHR ECX,0x1f
00451577  ADD ECX,EDX
00451579  MOV EAX,ECX
0045157b  MOV dword ptr [EBP + -0x4],ECX
0045157e  MOV ESI,EDI
00451580  TEST EDI,EDI
00451582  JZ 0x00451592
00451584  CDQ
00451585  IDIV ESI
00451587  MOV EAX,ESI
00451589  MOV ESI,EDX
0045158b  TEST EDX,EDX
0045158d  JNZ 0x00451584
0045158f  MOV dword ptr [EBP + -0x4],EAX
00451592  CMP EAX,ECX
00451594  JGE 0x0045166a
0045159a  TEST EAX,EAX
0045159c  JLE 0x0045166a
004515a2  MOV EDX,dword ptr [EBP + 0x8]
004515a5  LEA ECX,[EDI + EDI*0x4]
004515a8  ADD ECX,ECX
004515aa  LEA EAX,[EAX + EAX*0x4]
004515ad  ADD ECX,ECX
004515af  LEA EAX,[EDX + EAX*0x4]
004515b2  MOV dword ptr [EBP + -0x8],ECX
004515b5  MOV dword ptr [EBP + -0xc],EAX
004515b8  JMP 0x004515c3
004515c0  MOV ECX,dword ptr [EBP + -0x8]
004515c3  MOV ESI,EAX
004515c5  ADD EAX,ECX
004515c7  MOV ECX,dword ptr [EBP + 0x8]
004515ca  CMP EAX,EBX
004515cc  JZ 0x004515d0
004515ce  MOV ECX,EAX
004515d0  MOV EBX,dword ptr [ESI + 0x8]
004515d3  MOV EAX,dword ptr [ESI]
004515d5  MOV EDX,dword ptr [ESI + 0x4]
004515d8  MOV dword ptr [EBP + -0x18],EBX
004515db  MOV EBX,dword ptr [ESI + 0xc]
004515de  MOV dword ptr [EBP + -0x14],EBX
004515e1  MOV EBX,dword ptr [ESI + 0x10]
004515e4  MOV dword ptr [EBP + -0x10],EBX
004515e7  MOV EBX,dword ptr [ECX]
004515e9  MOV dword ptr [ESI],EBX
004515eb  MOV EBX,dword ptr [ECX + 0x4]
004515ee  MOV dword ptr [ESI + 0x4],EBX
004515f1  MOV EBX,dword ptr [ECX + 0x8]
004515f4  MOV dword ptr [ESI + 0x8],EBX
004515f7  MOV EBX,dword ptr [ECX + 0xc]
004515fa  MOV dword ptr [ESI + 0xc],EBX
004515fd  MOV EBX,dword ptr [ECX + 0x10]
00451600  MOV dword ptr [ESI + 0x10],EBX
00451603  MOV EBX,dword ptr [EBP + 0xc]
00451606  MOV dword ptr [ECX],EAX
00451608  MOV EAX,dword ptr [EBP + -0x18]
0045160b  MOV dword ptr [ECX + 0x4],EDX
0045160e  MOV EDX,dword ptr [EBP + -0x14]
00451611  MOV dword ptr [ECX + 0x8],EAX
00451614  MOV EAX,dword ptr [EBP + -0x10]
00451617  MOV dword ptr [ECX + 0xc],EDX
0045161a  MOV dword ptr [ECX + 0x10],EAX
0045161d  MOV EDX,EBX
0045161f  SUB EDX,ECX
00451621  MOV EAX,0x66666667
00451626  IMUL EDX
00451628  SAR EDX,0x3
0045162b  MOV EAX,EDX
0045162d  SHR EAX,0x1f
00451630  ADD EAX,EDX
00451632  MOV ESI,ECX
00451634  CMP EDI,EAX
00451636  JGE 0x0045163d
00451638  ADD ECX,dword ptr [EBP + -0x8]
0045163b  JMP 0x0045164a
0045163d  MOV EDX,dword ptr [EBP + 0x8]
00451640  MOV ECX,EDI
00451642  SUB ECX,EAX
00451644  LEA ECX,[ECX + ECX*0x4]
00451647  LEA ECX,[EDX + ECX*0x4]
0045164a  MOV EAX,dword ptr [EBP + -0xc]
0045164d  CMP ECX,EAX
0045164f  JNZ 0x004515d0
00451655  MOV ECX,dword ptr [EBP + -0x4]
00451658  DEC ECX
00451659  SUB EAX,0x14
0045165c  MOV dword ptr [EBP + -0x4],ECX
0045165f  MOV dword ptr [EBP + -0xc],EAX
00451662  TEST ECX,ECX
00451664  JG 0x004515c0
0045166a  POP EDI
0045166b  POP ESI
0045166c  POP EBX
0045166d  MOV ESP,EBP
0045166f  POP EBP
00451670  RET

================= EXTERNAL:0000039b _Xlength_error size=0 =================
callers:
  0050e32c  (none)
  004a6360  004a6350 FUN_004a6350
  004e0775  004e0750 FUN_004e0750
  004933af  00493250 FUN_00493250
  0049708d  00497050 FUN_00497050
  0043ca77  0043ca50 FUN_0043ca50
  0042805d  00428050 FUN_00428050
  0040346e  00403450 FUN_00403450
  004d9461  004d9440 FUN_004d9440
  004cc132  004cbf40 FUN_004cbf40
  004b0f5e  004b0f40 FUN_004b0f40
  00479399  00479340 FUN_00479340
  0042d242  0042bb40 FUN_0042bb40
  00495de8  00494350 FUN_00494350
  0041d45e  0041d440 FUN_0041d440
  004ee48c  004ee470 FUN_004ee470
  004bd5c4  004bd570 FUN_004bd570
  00454a99  00454a70 FUN_00454a70
  0041dcad  0041dc70 FUN_0041dc70
  0040588f  00405870 FUN_00405870
(decompile failed)
---- raw disasm ----

