================= 0044e6e0 FUN_0044e6e0 size=127 =================
callers:
  00450b78  00450b20 FUN_00450b20 size=531
  00445f51  00445cd0 FUN_00445cd0 size=1012
  00447c70  00447b90 FUN_00447b90 size=317
  00444bd2  00444aa0 FUN_00444aa0 size=1572
  00444d29  00444aa0 FUN_00444aa0 size=1572
  00444da6  00444aa0 FUN_00444aa0 size=1572
  004453cb  004450d0 FUN_004450d0 size=858
  004455ef  00445570 FUN_00445570 size=151
  004461ff  004460d0 FUN_004460d0 size=6830
  00446248  004460d0 FUN_004460d0 size=6830
  0044648f  004460d0 FUN_004460d0 size=6830
  004477b7  004460d0 FUN_004460d0 size=6830

int __thiscall FUN_0044e6e0(int param_1,char param_2)

{
  int iVar1;
  uint uVar2;
  int iVar3;
  uint uVar4;
  int unaff_ESI;
  uint uVar5;
  
  iVar3 = *(int *)(unaff_ESI + 0x20);
  if ((((-1 < param_1) && (param_1 < *(int *)(iVar3 + 0x44) - *(int *)(iVar3 + 0x40) >> 2)) &&
      (iVar3 = *(int *)(*(int *)(iVar3 + 0x40) + param_1 * 4), iVar3 != 0)) &&
     (*(int *)(iVar3 + 0x44) == *(int *)(unaff_ESI + 0x44))) {
    uVar2 = *(int *)(iVar3 + 0x4c) - *(int *)(unaff_ESI + 0x4c);
    uVar5 = *(int *)(iVar3 + 0x48) - *(int *)(unaff_ESI + 0x48);
    uVar4 = (int)uVar2 >> 0x1f;
    iVar3 = (uVar2 ^ uVar4) - uVar4;
    uVar2 = (int)uVar5 >> 0x1f;
    iVar1 = (uVar5 ^ uVar2) - uVar2;
    if (param_2 != '\0') {
      return iVar3 + iVar1;
    }
    if (iVar3 < iVar1) {
      iVar3 = iVar1;
    }
    return iVar3;
  }
  return 10000000;
}


---- raw disasm ----
0044e6e0  PUSH EBP
0044e6e1  MOV EBP,ESP
0044e6e3  MOV EAX,dword ptr [ESI + 0x20]
0044e6e6  SUB ESP,0x8
0044e6e9  PUSH EDI
0044e6ea  TEST ECX,ECX
0044e6ec  JS 0x0044e705
0044e6ee  MOV EDX,dword ptr [EAX + 0x44]
0044e6f1  SUB EDX,dword ptr [EAX + 0x40]
0044e6f4  SAR EDX,0x2
0044e6f7  CMP ECX,EDX
0044e6f9  JGE 0x0044e705
0044e6fb  MOV EAX,dword ptr [EAX + 0x40]
0044e6fe  MOV EAX,dword ptr [EAX + ECX*0x4]
0044e701  TEST EAX,EAX
0044e703  JNZ 0x0044e711
0044e705  MOV EAX,0x989680
0044e70a  POP EDI
0044e70b  MOV ESP,EBP
0044e70d  POP EBP
0044e70e  RET 0x4
0044e711  MOV ECX,dword ptr [EAX + 0x44]
0044e714  CMP ECX,dword ptr [ESI + 0x44]
0044e717  JNZ 0x0044e705
0044e719  MOV EDX,dword ptr [EAX + 0x48]
0044e71c  MOV ECX,dword ptr [EAX + 0x4c]
0044e71f  MOV EAX,ECX
0044e721  SUB ECX,dword ptr [ESI + 0x4c]
0044e724  MOV dword ptr [EBP + -0x4],EAX
0044e727  MOV EDI,EDX
0044e729  SUB EDI,dword ptr [ESI + 0x48]
0044e72c  MOV EAX,ECX
0044e72e  MOV dword ptr [EBP + -0x8],EDX
0044e731  CDQ
0044e732  MOV ECX,EAX
0044e734  XOR ECX,EDX
0044e736  SUB ECX,EDX
0044e738  MOV EAX,EDI
0044e73a  CDQ
0044e73b  XOR EAX,EDX
0044e73d  SUB EAX,EDX
0044e73f  CMP byte ptr [EBP + 0x8],0x0
0044e743  JZ 0x0044e750
0044e745  ADD ECX,EAX
0044e747  MOV EAX,ECX
0044e749  POP EDI
0044e74a  MOV ESP,EBP
0044e74c  POP EBP
0044e74d  RET 0x4
0044e750  CMP EAX,ECX
0044e752  JLE 0x0044e756
0044e754  MOV ECX,EAX
0044e756  MOV EAX,ECX
0044e758  POP EDI
0044e759  MOV ESP,EBP
0044e75b  POP EBP
0044e75c  RET 0x4

================= 0044dff0 FUN_0044dff0 size=356 =================
callers:
  004418fa  00440e20 FUN_00440e20 size=9063
  0044235b  00440e20 FUN_00440e20 size=9063
  004426d8  00440e20 FUN_00440e20 size=9063
  0044270a  00440e20 FUN_00440e20 size=9063
  00444e1e  00444aa0 FUN_00444aa0 size=1572
  004453a3  004450d0 FUN_004450d0 size=858
  004455f7  00445570 FUN_00445570 size=151
  00445b20  00445a70 FUN_00445a70 size=298
  00445c6b  00445ba0 FUN_00445ba0 size=300
  00446207  004460d0 FUN_004460d0 size=6830
  00446497  004460d0 FUN_004460d0 size=6830
  0044b5b4  0044b530 FUN_0044b530 size=325
  00477076  00476fe0 FUN_00476fe0 size=616
  00477087  00476fe0 FUN_00476fe0 size=616
  00477092  00476fe0 FUN_00476fe0 size=616
  004770a5  00476fe0 FUN_00476fe0 size=616

int FUN_0044dff0(int param_1)

{
  int iVar1;
  int iVar2;
  int iVar3;
  int iVar4;
  int *piVar5;
  int local_14;
  int local_c;
  int local_8;
  
  iVar2 = FUN_0043a940(*(undefined4 *)(param_1 + 0x28));
  local_8 = *(int *)(iVar2 + 0x14c);
  if (*(int *)(param_1 + 0x50) != 0) {
    local_c = 0;
    iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
    if (0 < iVar2) {
      do {
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x4c))(local_c);
        if (iVar2 != 0) {
          iVar2 = *(int *)(iVar2 + 0x28);
          FUN_0043ab00();
          if (local_14 == DAT_0059f370) {
            if ((iVar2 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar2)) goto LAB_0044e12a;
            iVar4 = *(int *)(DAT_0059f35c + iVar2 * 4);
          }
          else {
            iVar4 = *(int *)(DAT_0059f35c + *(int *)(local_14 + 0x10) * 4);
          }
          if (iVar4 != 0) {
            iVar1 = *(int *)(iVar4 + 8);
            if ((iVar1 == 1) && (iVar3 = FUN_0043a940(iVar2), 0 < *(int *)(iVar3 + 0x14c))) {
              iVar2 = FUN_0043a940(iVar2);
              local_8 = local_8 + *(int *)(iVar2 + 0x14c);
            }
            if ((iVar1 == 2) && (iVar2 = *(int *)(iVar4 + 0x1fc), iVar2 != 0)) {
              iVar4 = *(int *)(iVar2 + 0xc) - *(int *)(iVar2 + 8) >> 2;
              if (iVar4 != 0) {
                piVar5 = *(int **)(iVar2 + 8);
                do {
                  if ((*piVar5 != 0) && (*(int *)(*piVar5 + 4) == 4)) {
                    FUN_004f30a0();
                  }
                  piVar5 = piVar5 + 1;
                  iVar4 = iVar4 + -1;
                } while (iVar4 != 0);
              }
              FUN_0048ce00(0x3f800000);
              local_8 = FUN_004f30a0();
            }
          }
        }
LAB_0044e12a:
        local_c = local_c + 1;
        iVar2 = (**(code **)(**(int **)(param_1 + 0x50) + 0x48))();
      } while (local_c < iVar2);
    }
  }
  return local_8;
}


---- raw disasm ----
0044dff0  PUSH EBP
0044dff1  MOV EBP,ESP
0044dff3  SUB ESP,0x10
0044dff6  PUSH EBX
0044dff7  PUSH EDI
0044dff8  MOV EDI,dword ptr [EBP + 0x8]
0044dffb  MOV EAX,dword ptr [EDI + 0x28]
0044dffe  PUSH EAX
0044dfff  CALL 0x0043a940
0044e004  CMP dword ptr [EDI + 0x50],0x0
0044e008  MOV EBX,dword ptr [EAX + 0x14c]
0044e00e  MOV dword ptr [EBP + -0x4],EBX
0044e011  JZ 0x0044e14a
0044e017  MOV ECX,dword ptr [EDI + 0x50]
0044e01a  MOV EDX,dword ptr [ECX]
0044e01c  MOV EAX,dword ptr [EDX + 0x48]
0044e01f  PUSH ESI
0044e020  XOR ESI,ESI
0044e022  MOV dword ptr [EBP + -0x8],ESI
0044e025  CALL EAX
0044e027  TEST EAX,EAX
0044e029  JLE 0x0044e149
0044e02f  NOP
0044e030  MOV ECX,dword ptr [EDI + 0x50]
0044e033  MOV EDX,dword ptr [ECX]
0044e035  MOV EAX,dword ptr [EDX + 0x4c]
0044e038  PUSH ESI
0044e039  CALL EAX
0044e03b  TEST EAX,EAX
0044e03d  JZ 0x0044e12a
0044e043  MOV ESI,dword ptr [EAX + 0x28]
0044e046  MOV EDI,ESI
0044e048  LEA EBX,[EBP + -0xc]
0044e04b  LEA EAX,[EBP + -0x10]
0044e04e  MOV ECX,0x59f36c
0044e053  MOV dword ptr [EBP + -0xc],EDI
0044e056  CALL 0x0043ab00
0044e05b  MOV EAX,dword ptr [EBP + -0x10]
0044e05e  CMP EAX,dword ptr [0x0059f370]
0044e064  JNZ 0x0044e08b
0044e066  TEST EDI,EDI
0044e068  JS 0x0044e12a
0044e06e  MOV ECX,dword ptr [0x0059f360]
0044e074  MOV EAX,[0x0059f35c]
0044e079  SUB ECX,EAX
0044e07b  SAR ECX,0x2
0044e07e  CMP EDI,ECX
0044e080  JGE 0x0044e12a
0044e086  MOV EDI,dword ptr [EAX + EDI*0x4]
0044e089  JMP 0x0044e096
0044e08b  MOV EDX,dword ptr [EAX + 0x10]
0044e08e  MOV EAX,[0x0059f35c]
0044e093  MOV EDI,dword ptr [EAX + EDX*0x4]
0044e096  TEST EDI,EDI
0044e098  JZ 0x0044e12a
0044e09e  MOV EBX,dword ptr [EDI + 0x8]
0044e0a1  CMP EBX,0x1
0044e0a4  JNZ 0x0044e0c4
0044e0a6  PUSH ESI
0044e0a7  CALL 0x0043a940
0044e0ac  CMP dword ptr [EAX + 0x14c],0x0
0044e0b3  JLE 0x0044e0c4
0044e0b5  PUSH ESI
0044e0b6  CALL 0x0043a940
0044e0bb  MOV ECX,dword ptr [EAX + 0x14c]
0044e0c1  ADD dword ptr [EBP + -0x4],ECX
0044e0c4  CMP EBX,0x2
0044e0c7  JNZ 0x0044e12a
0044e0c9  MOV ESI,dword ptr [EDI + 0x1fc]
0044e0cf  TEST ESI,ESI
0044e0d1  JZ 0x0044e12a
0044e0d3  MOV EAX,dword ptr [ESI + 0xc]
0044e0d6  SUB EAX,dword ptr [ESI + 0x8]
0044e0d9  SAR EAX,0x2
0044e0dc  TEST EAX,EAX
0044e0de  JZ 0x0044e102
0044e0e0  MOV EDI,dword ptr [ESI + 0x8]
0044e0e3  MOV EBX,EAX
0044e0e5  MOV EAX,dword ptr [EDI]
0044e0e7  TEST EAX,EAX
0044e0e9  JZ 0x0044e0fc
0044e0eb  CMP dword ptr [EAX + 0x4],0x4
0044e0ef  JNZ 0x0044e0fc
0044e0f1  FLD float ptr [EAX + 0x10]
0044e0f4  CALL 0x004f30a0
0044e0f9  ADD dword ptr [EBP + -0x4],EAX
0044e0fc  ADD EDI,0x4
0044e0ff  DEC EBX
0044e100  JNZ 0x0044e0e5
0044e102  FILD dword ptr [EBP + -0x4]
0044e105  PUSH ECX
0044e106  LEA EDX,[EBP + -0x4]
0044e109  MOV EDI,0x12
0044e10e  FSTP float ptr [EBP + -0x4]
0044e111  XOR EBX,EBX
0044e113  FLD1
0044e115  MOV ECX,ESI
0044e117  FSTP float ptr [ESP]
0044e11a  CALL 0x0048ce00
0044e11f  FLD float ptr [EBP + -0x4]
0044e122  CALL 0x004f30a0
0044e127  MOV dword ptr [EBP + -0x4],EAX
0044e12a  MOV EDI,dword ptr [EBP + 0x8]
0044e12d  MOV ECX,dword ptr [EDI + 0x50]
0044e130  MOV ESI,dword ptr [EBP + -0x8]
0044e133  MOV EDX,dword ptr [ECX]
0044e135  MOV EAX,dword ptr [EDX + 0x48]
0044e138  INC ESI
0044e139  MOV dword ptr [EBP + -0x8],ESI
0044e13c  CALL EAX
0044e13e  CMP ESI,EAX
0044e140  JL 0x0044e030
0044e146  MOV EBX,dword ptr [EBP + -0x4]
0044e149  POP ESI
0044e14a  POP EDI
0044e14b  MOV EAX,EBX
0044e14d  POP EBX
0044e14e  MOV ESP,EBP
0044e150  POP EBP
0044e151  RET 0x4

================= 0044e890 FUN_0044e890 size=286 =================
callers:
  00447b19  004460d0 FUN_004460d0 size=6830
  004485b7  00447cd0 FUN_00447cd0 size=2351
  0044884b  004486a0 FUN_004486a0 size=454

void FUN_0044e890(char param_1,char param_2)

{
  char cVar1;
  int iVar2;
  undefined4 *puVar3;
  undefined4 **ppuVar4;
  undefined4 *puVar5;
  int unaff_EBX;
  int iVar6;
  undefined4 uVar7;
  undefined4 *local_10;
  undefined4 *local_c;
  int local_8;
  
  iVar6 = 0;
  local_8 = 0;
  iVar2 = (**(code **)(**(int **)(unaff_EBX + 0x50) + 0x48))();
  if (0 < iVar2) {
    do {
      iVar2 = (**(code **)(**(int **)(unaff_EBX + 0x50) + 0x4c))(iVar6);
      if (iVar2 != 0) {
        iVar6 = *(int *)(iVar2 + 0x28);
        cVar1 = *(char *)((int)DAT_0059f370[1] + 0x15);
        puVar3 = (undefined4 *)DAT_0059f370[1];
        local_c = DAT_0059f370;
        while (puVar5 = puVar3, cVar1 == '\0') {
          if ((int)puVar5[3] < iVar6) {
            puVar3 = (undefined4 *)puVar5[2];
            puVar5 = local_c;
          }
          else {
            puVar3 = (undefined4 *)*puVar5;
          }
          cVar1 = *(char *)((int)puVar3 + 0x15);
          local_c = puVar5;
        }
        if ((local_c == DAT_0059f370) || (iVar6 < (int)local_c[3])) {
          local_10 = DAT_0059f370;
          ppuVar4 = &local_10;
        }
        else {
          ppuVar4 = &local_c;
        }
        if (*ppuVar4 == DAT_0059f370) {
          if ((iVar6 < 0) || (DAT_0059f360 - DAT_0059f35c >> 2 <= iVar6)) goto LAB_0044e98d;
          iVar6 = *(int *)(DAT_0059f35c + iVar6 * 4);
        }
        else {
          iVar6 = *(int *)(DAT_0059f35c + (*ppuVar4)[4] * 4);
        }
        if (((iVar6 != 0) && (*(int *)(iVar6 + 8) == 2)) && (*(int *)(iVar6 + 0x1fc) != 0)) {
          iVar6 = *(int *)(*(int *)(iVar6 + 0x1fc) + 4);
          if (((iVar6 == 1) || (iVar6 == 7)) || ((iVar6 == 8 || (iVar6 == 9)))) {
            uVar7 = *(undefined4 *)(iVar2 + 0x24);
          }
          else if ((param_1 == '\0') || (iVar6 != 4)) {
            if ((param_2 == '\0') || (iVar6 != 0xd)) goto LAB_0044e98d;
            uVar7 = *(undefined4 *)(iVar2 + 0x24);
          }
          else {
            uVar7 = *(undefined4 *)(iVar2 + 0x24);
          }
          FUN_0044c630(uVar7);
        }
      }
LAB_0044e98d:
      iVar6 = local_8 + 1;
      local_8 = iVar6;
      iVar2 = (**(code **)(**(int **)(unaff_EBX + 0x50) + 0x48))();
    } while (iVar6 < iVar2);
  }
  return;
}



================= 004314e0 FUN_004314e0 size=173 =================
callers:
  0044bff2  0044bef0 FUN_0044bef0 size=1846
  0044c694  0044c630 FUN_0044c630 size=384
  0045706c  00456de0 FUN_00456de0 size=735
  004505cf  00450370 FUN_00450370 size=656
  00450972  00450960 FUN_00450960 size=253
  00450a03  00450960 FUN_00450960 size=253
  00446199  004460d0 FUN_004460d0 size=6830
  004466dd  004460d0 FUN_004460d0 size=6830
  00446987  004460d0 FUN_004460d0 size=6830
  004488ae  00448870 FUN_00448870 size=231
  00448dad  00448a70 FUN_00448a70 size=1135
  0044f85d  0044f810 FUN_0044f810 size=1257
  0044fa33  0044f810 FUN_0044f810 size=1257
  0044fe0f  0044fd00 FUN_0044fd00 size=347
  00488469  00488390 FUN_00488390 size=400
  00447daa  00447cd0 FUN_00447cd0 size=2351
  0044801c  00447cd0 FUN_00447cd0 size=2351
  00448739  004486a0 FUN_004486a0 size=454
  00448744  004486a0 FUN_004486a0 size=454
  00450013  0044ff40 FUN_0044ff40 size=649
  00450200  004501d0 FUN_004501d0 size=125
  0042be58  0042bb40 FUN_0042bb40 size=5889
  0042c3ab  0042bb40 FUN_0042bb40 size=5889
  0042c43f  0042bb40 FUN_0042bb40 size=5889
  0042c807  0042bb40 FUN_0042bb40 size=5889

int __fastcall FUN_004314e0(int param_1)

{
  uint uVar1;
  uint uVar2;
  int iVar3;
  void *pvVar4;
  uint uVar5;
  int unaff_EBX;
  int *piVar6;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004ff37c;
  local_10 = *unaff_FS_OFFSET;
  uVar1 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  if (-1 < unaff_EBX) {
    uVar5 = 0;
    uVar2 = *(int *)(param_1 + 0x54) - *(int *)(param_1 + 0x50) >> 2;
    if (uVar2 != 0) {
      piVar6 = *(int **)(param_1 + 0x50);
      do {
        iVar3 = *piVar6;
        if ((iVar3 != 0) && (*(int *)(iVar3 + 4) == unaff_EBX)) goto LAB_00431535;
        uVar5 = uVar5 + 1;
        piVar6 = piVar6 + 1;
      } while (uVar5 < uVar2);
    }
  }
  iVar3 = 0;
LAB_00431535:
  if (iVar3 == 0) {
    pvVar4 = operator_new(0xd8);
    local_8 = 0;
    if (pvVar4 == (void *)0x0) {
      iVar3 = 0;
    }
    else {
      iVar3 = FUN_00429eb0(pvVar4,unaff_EBX);
    }
    local_8 = 0xffffffff;
    FUN_00436550(uVar1);
  }
  *unaff_FS_OFFSET = local_10;
  return iVar3;
}



================= 00444720 FUN_00444720 size=884 =================
callers:
  00444073  00444030 FUN_00444030 size=1248

undefined4 FUN_00444720(int *param_1,undefined4 *param_2,int *param_3)

{
  char cVar1;
  int *in_EAX;
  int iVar2;
  int iVar3;
  int *piVar4;
  int unaff_ESI;
  bool bVar5;
  
  *param_2 = 0;
  if (in_EAX != (int *)0x0) {
    if (DAT_005a09e7 == '\0') {
      piVar4 = *(int **)(*(int *)(unaff_ESI + 0x20) + 0x98);
    }
    else {
      iVar3 = *(int *)(unaff_ESI + 0x20);
      iVar2 = *(int *)(iVar3 + 0x28);
      piVar4 = piRam0000003c;
      if ((-1 < iVar2) && (iVar2 < *(int *)(iVar3 + 0x34) - *(int *)(iVar3 + 0x30) >> 2)) {
        piVar4 = *(int **)(*(int *)(*(int *)(iVar3 + 0x30) + iVar2 * 4) + 0x3c);
      }
    }
    if (in_EAX != piVar4) {
      bVar5 = in_EAX == *(int **)(unaff_ESI + 0x44);
      iVar2 = FUN_0043a940(*(undefined4 *)(unaff_ESI + 0x28));
      *param_3 = *param_1;
      iVar3 = param_1[1];
      param_3[1] = iVar3;
      if ((-1 < *param_3) && (-1 < iVar3)) {
        if (*(int *)(iVar2 + 8) == 3) {
          if (in_EAX == *(int **)(*(int *)(unaff_ESI + 0x20) + 0x9c)) {
            *param_2 = DAT_005a0980;
            cVar1 = FUN_004458e0(param_3);
            if (cVar1 != '\0') {
              *param_2 = *(undefined4 *)(iVar2 + 0x180);
              return 8;
            }
          }
        }
        else {
          cVar1 = (**(code **)(*in_EAX + 0x8c))(*(undefined4 *)(unaff_ESI + 0x24),param_1);
          if (cVar1 == '\0') {
            (**(code **)(*in_EAX + 0x54))(param_3);
            iVar3 = FUN_00456c30();
            if (iVar3 == 0) {
              return 0;
            }
            if (bVar5) {
              iVar2 = *(int *)(unaff_ESI + 0x30);
              if (iVar2 == 1) {
                return 0;
              }
              if ((((iVar2 != 2) && (iVar2 != 3)) && (iVar2 != 4)) && (iVar2 != 5)) {
                return 0;
              }
              cVar1 = FUN_00444aa0(0);
              if (cVar1 != '\0') {
                *param_2 = DAT_005a0970;
                return 4;
              }
              cVar1 = FUN_004450d0(*(undefined4 *)(iVar3 + 0x24),1,1);
              if (cVar1 != '\0') {
                *param_2 = DAT_005a0974;
                return 5;
              }
              cVar1 = FUN_00445570();
              if (cVar1 != '\0') {
                *param_2 = DAT_005a0984;
                return 9;
              }
              cVar1 = FUN_00445430();
              if (cVar1 == '\0') {
                return 0;
              }
              goto LAB_004448b2;
            }
            iVar3 = *(int *)(iVar2 + 8);
            if (iVar3 == 1) {
              cVar1 = FUN_0044b7d0();
              if (cVar1 == '\0') {
                return 0;
              }
              *param_2 = DAT_005a0978;
              return 6;
            }
            if (iVar3 == 2) {
              cVar1 = FUN_0044b7d0();
              if (cVar1 == '\0') {
                return 0;
              }
              *param_2 = DAT_005a0978;
              return 6;
            }
            if (iVar3 != 0) {
              return 0;
            }
            if (in_EAX != *(int **)(*(int *)(unaff_ESI + 0x20) + 0x9c)) {
              return 0;
            }
          }
          else {
            if (in_EAX[2] != 1) {
              if (*(int *)(iVar2 + 8) == 1) {
                return 0;
              }
              if (*(int *)(iVar2 + 8) == 2) {
                return 0;
              }
            }
            if (!bVar5) {
              if (in_EAX == *(int **)(*(int *)(unaff_ESI + 0x20) + 0x9c)) {
                cVar1 = FUN_00445610();
                if (cVar1 == '\0') {
                  return 0;
                }
                *param_2 = *(undefined4 *)(iVar2 + 0x180);
                return 2;
              }
              iVar3 = FUN_00459d60();
              if (iVar3 == 0) {
                return 0xffffffff;
              }
              iVar3 = FUN_00459d60();
              if (in_EAX != *(int **)(iVar3 + 0x1c)) {
                return 0xffffffff;
              }
              *param_2 = DAT_005a0960;
              return 0;
            }
            cVar1 = FUN_0043d560();
            if (cVar1 != '\0') {
              return 0;
            }
            if (*(int *)(unaff_ESI + 0x30) == 1) {
              *param_2 = DAT_005a0964;
              return 1;
            }
            if (*(int *)(unaff_ESI + 0x30) != 9) {
LAB_004448b2:
              *param_2 = DAT_005a096c;
              return 3;
            }
          }
          cVar1 = FUN_00445610();
          if (cVar1 != '\0') {
            *param_2 = *(undefined4 *)(iVar2 + 0x180);
            return 2;
          }
        }
      }
      return 0;
    }
    if (*(int *)(unaff_ESI + 0x30) == 1) {
      *param_2 = DAT_005a0988;
      return 10;
    }
  }
  return 0xffffffff;
}



================= 00456b70 FUN_00456b70 size=180 =================
callers:
  004776e5  00477630 FUN_00477630 size=803
  0047786f  00477630 FUN_00477630 size=803
  0044c201  0044bef0 FUN_0044bef0 size=1846
  0044c241  0044bef0 FUN_0044bef0 size=1846
  004358ce  00435780 FUN_00435780 size=502
  004572e7  004570c0 FUN_004570c0 size=949
  00450804  00450610 FUN_00450610 size=847
  0044664a  004460d0 FUN_004460d0 size=6830
  004468fe  004460d0 FUN_004460d0 size=6830
  0044ccf9  0044cc70 FUN_0044cc70 size=670
  0044faef  0044f810 FUN_0044f810 size=1257
  00448043  00447cd0 FUN_00447cd0 size=2351
  0044875b  004486a0 FUN_004486a0 size=454
  00450052  0044ff40 FUN_0044ff40 size=649
  0045031e  00450250 FUN_00450250 size=283
  0045a657  0045a510 FUN_0045a510 size=495

int __thiscall FUN_00456b70(int param_1,undefined4 param_2,undefined4 param_3)

{
  char cVar1;
  uint uVar2;
  void *pvVar3;
  int iVar4;
  CCObject *this;
  int *unaff_FS_OFFSET;
  int local_10;
  undefined1 *puStack_c;
  undefined4 local_8;
  
  local_8 = 0xffffffff;
  puStack_c = &LAB_004fe60c;
  local_10 = *unaff_FS_OFFSET;
  uVar2 = DAT_00590580 ^ (uint)&stack0xfffffffc;
  *unaff_FS_OFFSET = (int)&local_10;
  pvVar3 = operator_new(0x78);
  this = (CCObject *)0x0;
  local_8 = 0;
  if (pvVar3 != (void *)0x0) {
    this = (CCObject *)FUN_00443190(param_1);
  }
  local_8 = 0xffffffff;
  iVar4 = *(int *)(param_1 + 0x44) - *(int *)(param_1 + 0x40) >> 2;
  cVar1 = FUN_00443300(iVar4,param_3);
  if (cVar1 == '\0') {
    cocos2d::CCObject::release(this);
    *unaff_FS_OFFSET = local_10;
    return -1;
  }
  FUN_00436550(uVar2);
  *unaff_FS_OFFSET = local_10;
  return iVar4;
}



######## string xrefs ########
=== "Effects/Teleport01" @0051d454 ===
  from 0047664e  00475f10 FUN_00475f10 size=3513
  from 004318d4  00431670 FUN_00431670 size=734
  from 00431933  00431670 FUN_00431670 size=734
=== "abilityReticle" @005217b8 ===
  from 0047baa0  0047a1d0 FUN_0047a1d0 size=8643
=== "AllyReticle01_OutsideRing.png" @00521798 ===
  from 0047ba2b  0047a1d0 FUN_0047a1d0 size=8643
=== "healReticle" @0052178c ===
  from 0047ba17  0047a1d0 FUN_0047a1d0 size=8643
=== "attackReticle" @00521720 ===
  from 0047b87c  0047a1d0 FUN_0047a1d0 size=8643

================= 00475f10 FUN_00475f10 size=3513 =================
callers:
  005211b4  (none)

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



================= 00431670 FUN_00431670 size=734 =================
callers:
  0042dde8  0042d720 FUN_0042d720 size=15414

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



(0047a1d0 too big, see its own file)
