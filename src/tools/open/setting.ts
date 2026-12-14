import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { OpenApiClient } from '../../open-client.js';
import { PAGE_REQ, PAGE_RESP, RESULT_WRAP, pageBody, runOpenTool } from './helpers.js';

const CHANNEL_ENUM =
  '渠道编码；wechat微信公众号,cp企业微信应用,webhook第三方webhook,mail邮件,sms短信,voice语音,extension插件,clawbot微信ClawBot,cmcc新消息ClawBot,qq QQ机器人';

export function registerSettingTools(server: McpServer, client: OpenApiClient): void {
  server.registerTool(
    'open_setting_get_user_settings',
    {
      title: '获取功能设置',
      description: [
        'GET /open/setting/getUserSettings - 获取功能设置；修改各开关前先调用以读取当前值。',
        `${RESULT_WRAP}`,
        'data: defaultChannel(用户令牌默认渠道,只读,修改用 add/editUserDefault), defaultChannelTxt, defaultWebhook,',
        'sendLimit(系统发送限制,只读:0无限制/1禁止发送/2限制微信/21限制单发微信/22限制群发微信),',
        'recevieLimit(0接收全部/1不接收), sendType(打开方式 0 H5/1小程序), isSend(0禁用/1启用),',
        'showIp(0隐藏/1显示), extension(微信消息转发,按位:0关闭/1插件/2App/3插件+App)。'
      ].join(' ')
    },
    async () => runOpenTool(client, () => client.get('/open/setting/getUserSettings'))
  );

  server.registerTool(
    'open_setting_change_default_channel',
    {
      title: '修改默认渠道（已废弃）',
      description: `POST /open/setting/changeDefaultChannel - 已废弃，请改用 add/editUserDefault。请求: defaultChannel, defaultWebhook(可选)。${RESULT_WRAP}`,
      inputSchema: {
        defaultChannel: z.string().describe('默认渠道编码'),
        defaultWebhook: z.string().optional().describe('默认 webhook/渠道参数')
      }
    },
    async (args) => runOpenTool(client, () => client.post('/open/setting/changeDefaultChannel', args))
  );

  server.registerTool(
    'open_setting_list_user_default',
    {
      title: '默认配置列表',
      description: [
        'POST /open/setting/listUserDefault - 按消息token配置的默认推送渠道列表。',
        PAGE_REQ,
        `${RESULT_WRAP} ${PAGE_RESP}`,
        `list 项: id(默认配置编号), channel(${CHANNEL_ENUM}), channelTxt(渠道名称), updateTime, name(令牌名称)。`
      ].join(' '),
      inputSchema: {
        current: z.number().int().optional().describe('当前所在分页数，默认1'),
        pageSize: z.number().int().optional().describe('每页大小，默认20，最大50')
      }
    },
    async ({ current, pageSize }) =>
      runOpenTool(client, () => client.post('/open/setting/listUserDefault', pageBody({ current, pageSize })))
  );

  server.registerTool(
    'open_setting_detail_user_default',
    {
      title: '默认配置详情',
      description: [
        'GET /open/setting/detailUserDefault - 默认配置详情。',
        '请求(url): id(默认配置编号,必填)。',
        `${RESULT_WRAP}`,
        `data: id, channel(${CHANNEL_ENUM}), option(渠道参数), pre(预处理编码), updateTime, name, tokenId(消息令牌id;用户令牌为0)。`
      ].join(' '),
      inputSchema: { id: z.number().describe('默认配置编号') }
    },
    async ({ id }) =>
      runOpenTool(client, () => client.get('/open/setting/detailUserDefault', { id }))
  );

  server.registerTool(
    'open_setting_add_user_default',
    {
      title: '新增默认配置',
      description: [
        'POST /open/setting/addUserDefault - 新增默认推送配置。',
        `请求: channel(${CHANNEL_ENUM},必填), option(渠道参数,必填), pre(预处理编码,必填可空串),`,
        'tokenId(消息令牌id,必填;用户令牌填0)。',
        `${RESULT_WRAP}`
      ].join(' '),
      inputSchema: {
        channel: z.string().describe(CHANNEL_ENUM),
        option: z.string().describe('渠道参数；webhook/cp 等需填具体编码'),
        pre: z.string().describe('预处理编码；无则传空字符串'),
        tokenId: z.number().describe('消息令牌id；用户令牌为0')
      }
    },
    async (args) => runOpenTool(client, () => client.post('/open/setting/addUserDefault', args))
  );

  server.registerTool(
    'open_setting_edit_user_default',
    {
      title: '修改默认配置',
      description: [
        'POST /open/setting/editUserDefault - 修改默认推送配置。',
        `请求: id(必填), channel(必填), tokenId(可选;用户令牌0;不传保持原令牌), option/pre(可选)。`,
        '整体覆盖：option、pre 不传即清空。',
        `${RESULT_WRAP}`,
        'data: 如「修改成功」。'
      ].join(' '),
      inputSchema: {
        id: z.number().describe('默认配置编号'),
        channel: z.string().describe(CHANNEL_ENUM),
        option: z.string().optional().describe('渠道参数；webhook和cp渠道需填具体编码；不传即清空'),
        pre: z.string().optional().describe('预处理编码；不传即清空'),
        tokenId: z.number().optional().describe('消息令牌id；用户令牌为0；不传保持原令牌')
      }
    },
    async (args) => runOpenTool(client, () => client.post('/open/setting/editUserDefault', args))
  );

  server.registerTool(
    'open_setting_delete_user_default',
    {
      title: '删除默认配置',
      description: [
        'DELETE /open/setting/deleteUserDefault - 高风险：删除默认配置。',
        '请求(url): id(默认配置编号,必填)。',
        `${RESULT_WRAP}`,
        'data: 如「默认配置删除成功」。'
      ].join(' '),
      inputSchema: { id: z.number().describe('默认配置编号') }
    },
    async ({ id }) =>
      runOpenTool(client, () => client.delete('/open/setting/deleteUserDefault', { id }))
  );

  server.registerTool(
    'open_setting_change_receive_limit',
    {
      title: '修改接收消息限制',
      description: [
        'GET /open/setting/changeRecevieLimit - 修改接收消息限制。',
        '请求(url): recevieLimit(0接收全部/1不接收消息,必填)。',
        `${RESULT_WRAP}`
      ].join(' '),
      inputSchema: {
        recevieLimit: z.number().int().describe('接收消息限制；0-接收全部，1-不接收消息')
      }
    },
    async ({ recevieLimit }) =>
      runOpenTool(client, () => client.get('/open/setting/changeRecevieLimit', { recevieLimit }))
  );

  server.registerTool(
    'open_setting_change_is_send',
    {
      title: '开启/关闭发送消息功能',
      description: [
        'GET /open/setting/changeIsSend - 开启或禁用发送消息功能。',
        '请求(url): isSend(0禁用/1启用,必填)。',
        `${RESULT_WRAP}`
      ].join(' '),
      inputSchema: { isSend: z.number().int().describe('发送消息功能；0-禁用，1-启用') }
    },
    async ({ isSend }) =>
      runOpenTool(client, () => client.get('/open/setting/changeIsSend', { isSend }))
  );

  server.registerTool(
    'open_setting_change_open_message_type',
    {
      title: '修改打开消息方式',
      description: [
        'GET /open/setting/changeOpenMessageType - 修改消息打开类型。',
        '请求(url): openMessageType(0:H5，1:小程序,必填)。',
        `${RESULT_WRAP}`
      ].join(' '),
      inputSchema: {
        openMessageType: z.number().int().describe('消息打开类型；0:H5，1:小程序')
      }
    },
    async ({ openMessageType }) =>
      runOpenTool(client, () => client.get('/open/setting/changeOpenMessageType', { openMessageType }))
  );

  server.registerTool(
    'open_setting_extension',
    {
      title: '修改微信渠道消息转发',
      description: [
        'GET /open/setting/extension - 微信渠道消息是否同步浏览器插件/App 接收。',
        '请求(url): forward(按位:0关闭/1插件/2App/3插件+App,必填)。',
        `${RESULT_WRAP}`
      ].join(' '),
      inputSchema: {
        forward: z.number().int().describe('按位组合；0:关闭，1:浏览器插件，2:App，3:插件+App')
      }
    },
    async ({ forward }) =>
      runOpenTool(client, () => client.get('/open/setting/extension', { forward }))
  );

  server.registerTool(
    'open_setting_show_ip',
    {
      title: '修改消息中是否显示IP',
      description: [
        'GET /open/setting/showIp - 消息详情中是否显示发送方IP。',
        '请求(url): showIp(0隐藏/1显示,必填)。',
        `${RESULT_WRAP}`
      ].join(' '),
      inputSchema: {
        showIp: z.number().int().describe('0:隐藏，1:显示')
      }
    },
    async ({ showIp }) =>
      runOpenTool(client, () => client.get('/open/setting/showIp', { showIp }))
  );
}
