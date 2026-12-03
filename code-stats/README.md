# code-stats

命令行代码量统计工具。作业模式下统计 C、C++、C#、Java、Python，输出 Files / Blank / Comment / Code / Funcs 五列，最后一行为 SUM。

其中 Funcs（函数个数）是按行首的定义形态做的近似统计：C/C++ 识别「返回类型 + 函数名 + 参数表」，Java/C# 额外允许修饰符，Python 识别 `def`；`else if (...)`、`if (...)` 这类控制语句会被排除。需要精确数字时应以语言自带工具（如 `clang -Xclang -ast-dump`、`pylint`）为准。

`--csv` / `--excel` 导出的表格在「注释行数」之后多一列「函数个数」，并附带每文件代码行的最大值、最小值、均值与中位数；`--json` 的 `summary`、`languages`、`files` 三个对象也都有 `functions` 字段。图形界面（`code_stats_gui.py`）的表格同样显示「函数个数」列。

## 使用

```powershell
cd "my-projects\code-stats"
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
