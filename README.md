# 智慧图书馆 Android 客户端

`front-android/` 是智慧图书馆系统的 Android 读者端，基于 Expo、React Native 和 TypeScript 开发，复用 Web 端与后端现有的接口契约。

## 项目定位

这个项目不是页面演示，而是面向读者侧的移动端应用。当前重点是把核心读者链路在 Android 上跑通，不包含后台管理端。

## 当前已实现功能

- 登录与本地会话持久化
- 首页聚合数据
- 图书列表与搜索
- 图书详情
- 我的资料与总览
- 我的书架
- 借阅追踪
- 我的预约
- 我的罚款
- 我的通知
- 帮助与反馈
- 服务预约
- 座位预约
- 推荐动态

## 技术栈

- Expo
- React Native
- TypeScript
- React Navigation
- AsyncStorage

## 运行前准备

请先确保以下依赖已经可用：

- Node.js 18+
- Android Studio 或可用的 Android 模拟器
- 已启动的后端服务，默认地址为 `http://10.0.2.2:8089/api`

## 快速开始

### 1. 安装依赖

```powershell
cd front-android
npm install
```

### 2. 配置环境变量

```powershell
Copy-Item .env.example .env
```

默认值说明：

- Android 模拟器：`http://10.0.2.2:8089/api`
- 真机调试：请改成局域网 IP 或 HTTPS 域名，不要使用 `localhost`

环境变量：

- `EXPO_PUBLIC_API_BASE_URL`: 后端 API 根地址

### 3. 启动开发服务

```powershell
cd front-android
npm run start
```

### 4. 运行到 Android

```powershell
cd front-android
npm run android
```

## 常用命令

```powershell
npm run start
npm run android
npm run typecheck
```

## 目录结构

- `App.tsx`：应用入口
- `src/navigation/`：底部导航与详情栈
- `src/screens/`：首页、图书、详情、登录、我的及各读者业务页
- `src/services/`：HTTP 封装与 API 服务
- `src/store/`：认证与登录态上下文
- `src/types/`：移动端业务类型
- `src/theme/`：颜色、间距、圆角等主题常量

## 对接的主要后端接口

- `POST /api/auth/login`
- `GET /api/public/home`
- `GET /api/users/me/profile`
- `GET /api/users/me/overview`
- `GET /api/books`
- `GET /api/books/search`
- `GET /api/books/{id}`

## 开发说明

- 这是 Android 读者端，不直接复用 Web 的 DOM 组件
- 复用的是同一套后端接口形状和业务映射
- 如果后端地址变化，优先修改 `.env` 中的 `EXPO_PUBLIC_API_BASE_URL`

## 当前限制

- 目前只覆盖读者侧，不包含后台管理能力
- 找回密码仍依赖当前后端联调方式
- 真机调试需要手动切换为局域网可访问地址
