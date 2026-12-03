# code-stats

命令行代码量统计工具。作业模式下只统计 C、C++、Java、Python，输出 Files / Blank / Comment / Code，最后一行为 SUM。

## 使用

```powershell
cd "E:\我的项目\code-stats"
python -m code_stats --course "D:\tcase1\testcase1"
```

如果 `python` 不可用，改用：

```powershell
py -m code_stats --course "D:\tcase1\testcase1"
```

## 内置测试集

`example/` 下有三套源码，地位相同，都可以直接统计，默认使用 `tcase1`：

- `example/tcase1`：C / Java / Python 完整测试集，约 5000 个文件
- `example/tcase2`：小型测试集，150 个文件
- `example/tcase3`：C 与 Python 测试集（coreutils、Tiny、c_demo 与 Python 标准库子集），约 3760 个文件

统计其中任意一套：

```powershell
python -m code_stats --course "example/tcase3"
```
