# 我的项目


当前项目：

| 文件夹 | 说明 |
|---|---|
| `code-stats` | 统计代码量（C / C++ / C# / Java / Python，含函数个数） |
| `math-quiz` | 数学能力提升：四则运算练习、数独、24 点（Web 端） |

## 代码量统计

```powershell
cd "my-projects\code-stats"
python -m code_stats --course "要统计的文件夹路径"
```

## 数学能力提升（Web 端）

`math-quiz/web/index.html` 是入口页，三个模块：四则运算（四种题型、三档难度）、数独（4×4 / 6×6 / 9×9，保证唯一解）、24 点（三档难度，判题用分数精确计算）。

个人主页服务（`profile-web/app.py`）会把 `/math/` 映射到 `math-quiz/web/`，从主页的项目导航直接进入。

```powershell
cd "my-projects\math-quiz"
python -m math_quiz          # 命令行版四则运算
```
